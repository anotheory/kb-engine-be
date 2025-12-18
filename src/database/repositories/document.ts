import { BaseRepository } from './base';
import { Document, DocumentMetadata } from '../../models';
import { logger } from '../../utils/logger';

/**
 * Document repository with Thai language support and advanced search capabilities
 */
export class DocumentRepository extends BaseRepository<Document> {
  constructor() {
    super('documents');
  }

  /**
   * Map database row to Document model
   */
  protected mapRow(row: any): Document {
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      content_type: row.content_type,
      file_path: row.file_path,
      s3_key: row.s3_key,
      file_size: parseInt(row.file_size),
      checksum: row.checksum,
      language: row.language,
      category_id: row.category_id,
      created_by: row.created_by,
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
      version: row.version,
      status: row.status,
      metadata: row.metadata as DocumentMetadata
    };
  }

  /**
   * Find documents by category
   */
  async findByCategory(categoryId: string, includeSubcategories: boolean = false): Promise<Document[]> {
    try {
      let query: string;
      let params: any[];

      if (includeSubcategories) {
        // Find documents in category and all subcategories
        query = `
          SELECT d.* FROM documents d
          JOIN categories c ON d.category_id = c.id
          WHERE c.path LIKE (
            SELECT path || '%' FROM categories WHERE id = $1
          )
          AND d.status = 'active'
          ORDER BY d.created_at DESC
        `;
        params = [categoryId];
      } else {
        // Find documents only in specific category
        query = `
          SELECT * FROM documents
          WHERE category_id = $1 AND status = 'active'
          ORDER BY created_at DESC
        `;
        params = [categoryId];
      }

      const result = await this.executeQuery(query, params);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to find documents by category', {
        categoryId,
        includeSubcategories,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Find documents by language
   */
  async findByLanguage(language: 'th' | 'en' | 'mixed'): Promise<Document[]> {
    return this.findAll('language = $1 AND status = $2', [language, 'active']);
  }

  /**
   * Find documents by content type
   */
  async findByContentType(contentType: 'pdf' | 'image' | 'text'): Promise<Document[]> {
    return this.findAll('content_type = $1 AND status = $2', [contentType, 'active']);
  }

  /**
   * Find documents by checksum (for duplicate detection)
   */
  async findByChecksum(checksum: string): Promise<Document[]> {
    return this.findAll('checksum = $1', [checksum]);
  }

  /**
   * Search documents with Thai language support
   */
  async searchDocuments(
    searchTerm: string,
    filters?: {
      categoryId?: string;
      language?: string;
      contentType?: string;
      dateFrom?: Date;
      dateTo?: Date;
    },
    limit: number = 50
  ): Promise<Document[]> {
    try {
      let whereConditions = ["status = 'active'"];
      let params: any[] = [searchTerm];
      let paramIndex = 2;

      // Add filters
      if (filters?.categoryId) {
        whereConditions.push(`category_id = $${paramIndex}`);
        params.push(filters.categoryId);
        paramIndex++;
      }

      if (filters?.language) {
        whereConditions.push(`language = $${paramIndex}`);
        params.push(filters.language);
        paramIndex++;
      }

      if (filters?.contentType) {
        whereConditions.push(`content_type = $${paramIndex}`);
        params.push(filters.contentType);
        paramIndex++;
      }

      if (filters?.dateFrom) {
        whereConditions.push(`created_at >= $${paramIndex}`);
        params.push(filters.dateFrom);
        paramIndex++;
      }

      if (filters?.dateTo) {
        whereConditions.push(`created_at <= $${paramIndex}`);
        params.push(filters.dateTo);
        paramIndex++;
      }

      const whereClause = whereConditions.join(' AND ');

      const query = `
        SELECT *, 
               ts_rank(
                 to_tsvector('english', title || ' ' || COALESCE(content, ''))::tsvector,
                 plainto_tsquery('english', $1)
               ) as rank
        FROM documents
        WHERE (
          to_tsvector('english', title || ' ' || COALESCE(content, '')) @@ plainto_tsquery('english', $1)
        ) AND ${whereClause}
        ORDER BY rank DESC, created_at DESC
        LIMIT $${paramIndex}
      `;

      params.push(limit);

      const result = await this.executeQuery(query, params);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error('Failed to search documents', {
        searchTerm,
        filters,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Get document statistics
   */
  async getStatistics(): Promise<{
    total: number;
    byLanguage: Record<string, number>;
    byContentType: Record<string, number>;
    byStatus: Record<string, number>;
  }> {
    try {
      const [totalResult, languageResult, contentTypeResult, statusResult] = await Promise.all([
        this.executeQuery('SELECT COUNT(*) as count FROM documents'),
        this.executeQuery('SELECT language, COUNT(*) as count FROM documents GROUP BY language'),
        this.executeQuery('SELECT content_type, COUNT(*) as count FROM documents GROUP BY content_type'),
        this.executeQuery('SELECT status, COUNT(*) as count FROM documents GROUP BY status')
      ]);

      return {
        total: parseInt(totalResult.rows[0].count),
        byLanguage: Object.fromEntries(
          languageResult.rows.map(row => [row.language, parseInt(row.count)])
        ),
        byContentType: Object.fromEntries(
          contentTypeResult.rows.map(row => [row.content_type, parseInt(row.count)])
        ),
        byStatus: Object.fromEntries(
          statusResult.rows.map(row => [row.status, parseInt(row.count)])
        )
      };
    } catch (error) {
      logger.error('Failed to get document statistics', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Update document version and create change record
   */
  async updateWithVersioning(
    id: string,
    updates: Partial<Document>,
    changedBy: string,
    changeReason?: string
  ): Promise<Document | null> {
    return this.executeInTransaction(async (client) => {
      // Get current document
      const currentResult = await client.query('SELECT * FROM documents WHERE id = $1', [id]);
      if (currentResult.rows.length === 0) {
        return null;
      }

      const currentDoc = this.mapRow(currentResult.rows[0]);

      // Update document with new version
      const newVersion = currentDoc.version + 1;
      const updateData = {
        ...updates,
        version: newVersion,
        updated_at: new Date()
      };

      const { setClause, values } = this.buildDocumentUpdateQuery(updateData);
      const updateQuery = `
        UPDATE documents
        SET ${setClause}
        WHERE id = $${values.length + 1}
        RETURNING *
      `;

      const updateResult = await client.query(updateQuery, [...values, id]);
      const updatedDoc = this.mapRow(updateResult.rows[0]);

      // Create change record
      await client.query(`
        INSERT INTO document_changes (document_id, change_type, old_values, new_values, changed_by, change_reason)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [
        id,
        'updated',
        JSON.stringify(currentDoc),
        JSON.stringify(updates),
        changedBy,
        changeReason
      ]);

      return updatedDoc;
    });
  }

  /**
   * Soft delete document (mark as deleted)
   */
  async softDelete(id: string, deletedBy: string, reason?: string): Promise<boolean> {
    return this.executeInTransaction(async (client) => {
      // Update document status
      const result = await client.query(
        'UPDATE documents SET status = $1, updated_at = $2 WHERE id = $3 AND status != $1',
        ['deleted', new Date(), id]
      );

      if (result.rowCount === 0) {
        return false;
      }

      // Create change record
      await client.query(`
        INSERT INTO document_changes (document_id, change_type, changed_by, change_reason)
        VALUES ($1, $2, $3, $4)
      `, [id, 'deleted', deletedBy, reason]);

      return true;
    });
  }

  /**
   * Helper method to execute queries
   */
  private async executeQuery(query: string, params?: any[]) {
    const { db } = await import('../connection');
    return db.query(query, params);
  }

  /**
   * Helper method to build update query for documents
   */
  private buildDocumentUpdateQuery(data: Partial<Document>): {
    setClause: string;
    values: any[];
  } {
    const entries = Object.entries(data).filter(([_, value]) => value !== undefined);
    const setClause = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
    const values = entries.map(([_, value]) => value);

    return { setClause, values };
  }
}