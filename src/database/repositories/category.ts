import { BaseRepository } from './base';
import { Category } from '../../models';
import { logger } from '../../utils/logger';

/**
 * Category repository with hierarchical structure support
 */
export class CategoryRepository extends BaseRepository<Category> {
  constructor() {
    super('categories');
  }

  /**
   * Map database row to Category model
   */
  protected mapRow(row: any): Category {
    return {
      id: row.id,
      name: row.name,
      name_th: row.name_th,
      description: row.description,
      description_th: row.description_th,
      parent_id: row.parent_id,
      path: row.path,
      level: row.level,
      sort_order: row.sort_order,
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
      document_count: row.document_count
    };
  }

  /**
   * Get root categories (level 0)
   */
  async getRootCategories(): Promise<Category[]> {
    return this.findAll('parent_id IS NULL', []);
  }

  /**
   * Get child categories of a parent
   */
  async getChildCategories(parentId: string): Promise<Category[]> {
    return this.findAll('parent_id = $1 ORDER BY sort_order, name', [parentId]);
  }

  /**
   * Get full category hierarchy
   */
  async getCategoryHierarchy(): Promise<Category[]> {
    try {
      const query = `
        WITH RECURSIVE category_tree AS (
          -- Base case: root categories
          SELECT *, 0 as depth
          FROM categories
          WHERE parent_id IS NULL
          
          UNION ALL
          
          -- Recursive case: child categories
          SELECT c.*, ct.depth + 1
          FROM categories c
          JOIN category_tree ct ON c.parent_id = ct.id
        )
        SELECT * FROM category_tree
        ORDER BY path, sort_order
      `;

      const result = await this.executeQuery(query);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to get category hierarchy', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Get category path from root to specified category
   */
  async getCategoryPath(categoryId: string): Promise<Category[]> {
    try {
      const query = `
        WITH RECURSIVE category_path AS (
          -- Start with the target category
          SELECT *
          FROM categories
          WHERE id = $1
          
          UNION ALL
          
          -- Recursively get parent categories
          SELECT c.*
          FROM categories c
          JOIN category_path cp ON c.id = cp.parent_id
        )
        SELECT * FROM category_path
        ORDER BY level
      `;

      const result = await this.executeQuery(query, [categoryId]);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to get category path', {
        categoryId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Get all subcategories of a category (including nested)
   */
  async getAllSubcategories(categoryId: string): Promise<Category[]> {
    try {
      const query = `
        WITH RECURSIVE subcategories AS (
          -- Start with the parent category
          SELECT *
          FROM categories
          WHERE id = $1
          
          UNION ALL
          
          -- Recursively get all child categories
          SELECT c.*
          FROM categories c
          JOIN subcategories s ON c.parent_id = s.id
        )
        SELECT * FROM subcategories
        WHERE id != $1  -- Exclude the parent category itself
        ORDER BY level, sort_order, name
      `;

      const result = await this.executeQuery(query, [categoryId]);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to get subcategories', {
        categoryId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Create category with automatic path generation
   */
  async createCategory(data: Omit<Category, 'id' | 'created_at' | 'updated_at' | 'path' | 'level' | 'document_count'>): Promise<Category> {
    return this.executeInTransaction(async (client) => {
      let path: string;
      let level: number;

      if (data.parent_id) {
        // Get parent category to build path
        const parentResult = await client.query('SELECT path, level FROM categories WHERE id = $1', [data.parent_id]);
        if (parentResult.rows.length === 0) {
          throw new Error('Parent category not found');
        }

        const parent = parentResult.rows[0];
        path = `${parent.path}/${data.name.toLowerCase().replace(/\s+/g, '-')}`;
        level = parent.level + 1;
      } else {
        // Root category
        path = `/${data.name.toLowerCase().replace(/\s+/g, '-')}`;
        level = 0;
      }

      const categoryData = {
        ...data,
        path,
        level,
        document_count: 0
      };

      const { columns, values, placeholders } = this.buildCategoryInsertQuery(categoryData);
      
      const query = `
        INSERT INTO categories (${columns})
        VALUES (${placeholders})
        RETURNING *
      `;

      const result = await client.query(query, values);
      return this.mapRow(result.rows[0]);
    });
  }

  /**
   * Move category to new parent (updates path for all subcategories)
   */
  async moveCategory(categoryId: string, newParentId: string | null): Promise<Category | null> {
    return this.executeInTransaction(async (client) => {
      // Get current category
      const currentResult = await client.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
      if (currentResult.rows.length === 0) {
        return null;
      }

      const currentCategory = this.mapRow(currentResult.rows[0]);

      // Calculate new path and level
      let newPath: string;
      let newLevel: number;

      if (newParentId) {
        const parentResult = await client.query('SELECT path, level FROM categories WHERE id = $1', [newParentId]);
        if (parentResult.rows.length === 0) {
          throw new Error('New parent category not found');
        }

        const parent = parentResult.rows[0];
        newPath = `${parent.path}/${currentCategory.name.toLowerCase().replace(/\s+/g, '-')}`;
        newLevel = parent.level + 1;
      } else {
        newPath = `/${currentCategory.name.toLowerCase().replace(/\s+/g, '-')}`;
        newLevel = 0;
      }

      // Update category
      await client.query(
        'UPDATE categories SET parent_id = $1, path = $2, level = $3, updated_at = $4 WHERE id = $5',
        [newParentId, newPath, newLevel, new Date(), categoryId]
      );

      // Update all subcategories' paths
      const oldPathPrefix = currentCategory.path;
      const newPathPrefix = newPath;
      const levelDifference = newLevel - currentCategory.level;

      await client.query(`
        UPDATE categories 
        SET path = $1 || substring(path from ${oldPathPrefix.length + 1}),
            level = level + $2,
            updated_at = $3
        WHERE path LIKE $4 AND id != $5
      `, [newPathPrefix, levelDifference, new Date(), `${oldPathPrefix}/%`, categoryId]);

      // Return updated category
      const updatedResult = await client.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
      return this.mapRow(updatedResult.rows[0]);
    });
  }

  /**
   * Search categories by name (Thai and English)
   */
  async searchCategories(searchTerm: string): Promise<Category[]> {
    try {
      const query = `
        SELECT *, 
               ts_rank(
                 to_tsvector('english', name || ' ' || name_th || ' ' || COALESCE(description, '') || ' ' || COALESCE(description_th, '')),
                 plainto_tsquery('english', $1)
               ) as rank
        FROM categories
        WHERE to_tsvector('english', name || ' ' || name_th || ' ' || COALESCE(description, '') || ' ' || COALESCE(description_th, '')) 
              @@ plainto_tsquery('english', $1)
        ORDER BY rank DESC, level, sort_order
      `;

      const result = await this.executeQuery(query, [searchTerm]);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to search categories', {
        searchTerm,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Update document count for category
   */
  async updateDocumentCount(categoryId: string): Promise<void> {
    try {
      await this.executeQuery(`
        UPDATE categories 
        SET document_count = (
          SELECT COUNT(*) 
          FROM documents 
          WHERE category_id = $1 AND status = 'active'
        )
        WHERE id = $1
      `, [categoryId]);
    } catch (error) {
      logger.error('Failed to update document count', {
        categoryId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Get categories with document counts
   */
  async getCategoriesWithCounts(): Promise<Category[]> {
    try {
      const query = `
        SELECT c.*, 
               COALESCE(doc_counts.active_count, 0) as document_count
        FROM categories c
        LEFT JOIN (
          SELECT category_id, COUNT(*) as active_count
          FROM documents
          WHERE status = 'active'
          GROUP BY category_id
        ) doc_counts ON c.id = doc_counts.category_id
        ORDER BY c.level, c.sort_order, c.name
      `;

      const result = await this.executeQuery(query);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to get categories with counts', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Helper method to execute queries
   */
  private async executeQuery(query: string, params?: any[]) {
    const { db } = await import('../connection');
    return db.query(query, params);
  }

  /**
   * Helper method to build insert query
   */
  private buildCategoryInsertQuery(data: any): {
    columns: string;
    values: any[];
    placeholders: string;
  } {
    const entries = Object.entries(data).filter(([_, value]) => value !== undefined);
    const columns = entries.map(([key]) => key).join(', ');
    const values = entries.map(([_, value]) => value);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');

    return { columns, values, placeholders };
  }
}