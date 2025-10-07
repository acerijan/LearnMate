import { BinarySearchTree, indexDocument } from '../algorithms/BinarySearchTree';

/**
 * Document Index Service
 * Manages BST indices for all documents
 */
class DocumentIndexService {
  private indices: Map<string, BinarySearchTree>;

  constructor() {
    this.indices = new Map();
  }

  /**
   * Create an index for a document
   */
  indexDocument(documentId: string, content: string): void {
    const bst = new BinarySearchTree();
    indexDocument(bst, documentId, content);
    this.indices.set(documentId, bst);
  }

  /**
   * Search for a word in a specific document's index
   */
  searchInDocument(documentId: string, word: string): any {
    const bst = this.indices.get(documentId);
    if (!bst) {
      throw new Error(`No index found for document ${documentId}`);
    }
    return bst.search(word);
  }

  /**
   * Find words with a given prefix in a document (for autocomplete)
   */
  findWordsWithPrefix(documentId: string, prefix: string): string[] {
    const bst = this.indices.get(documentId);
    if (!bst) {
      throw new Error(`No index found for document ${documentId}`);
    }
    return bst.findWordsWithPrefix(prefix);
  }

  /**
   * Get the most frequent words in a document
   */
  getMostFrequentWords(documentId: string, limit: number = 10): Array<{ word: string; totalFrequency: number }> {
    const bst = this.indices.get(documentId);
    if (!bst) {
      throw new Error(`No index found for document ${documentId}`);
    }
    return bst.getMostFrequentWords(limit);
  }

  /**
   * Get all indexed words for a document in sorted order
   */
  getAllWords(documentId: string): string[] {
    const bst = this.indices.get(documentId);
    if (!bst) {
      throw new Error(`No index found for document ${documentId}`);
    }
    return bst.getAllWordsSorted();
  }

  /**
   * Get index statistics for a document
   */
  getIndexStats(documentId: string): { totalWords: number; totalNodes: number } {
    const bst = this.indices.get(documentId);
    if (!bst) {
      throw new Error(`No index found for document ${documentId}`);
    }
    return bst.getStats();
  }

  /**
   * Search across all documents for a word
   */
  searchAcrossDocuments(word: string): Map<string, any> {
    const results = new Map();
    
    this.indices.forEach((bst, documentId) => {
      const node = bst.search(word);
      if (node) {
        results.set(documentId, node);
      }
    });

    return results;
  }

  /**
   * Remove index for a document
   */
  removeIndex(documentId: string): void {
    this.indices.delete(documentId);
  }

  /**
   * Check if a document has an index
   */
  hasIndex(documentId: string): boolean {
    return this.indices.has(documentId);
  }

  /**
   * Get total number of indexed documents
   */
  getIndexedDocumentCount(): number {
    return this.indices.size;
  }
}

// Singleton instance
export const documentIndexService = new DocumentIndexService();
