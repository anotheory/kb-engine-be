/**
 * Database repositories export
 * Provides access to all data repositories for the Knowledge Management System
 */

export { BaseRepository } from './base';
export { CategoryRepository } from './category';
export { DocumentRepository } from './document';

// Export repository instances for convenience
import { CategoryRepository } from './category';
import { DocumentRepository } from './document';

export const categoryRepository = new CategoryRepository();
export const documentRepository = new DocumentRepository();