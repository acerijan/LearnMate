/**
 * Binary Search Tree (BST) Implementation for Document Indexing
 * Academic Project Requirement: Algorithm 1 of 2
 * 
 * This BST is used to index words from documents for efficient searching and retrieval.
 * Each node stores a word and references to document locations where it appears.
 */

export interface DocumentReference {
  documentId: string;
  positions: number[]; // Character positions where the word appears
  frequency: number;
}

export class BSTNode {
  word: string;
  documentRefs: DocumentReference[];
  left: BSTNode | null;
  right: BSTNode | null;

  constructor(word: string) {
    this.word = word.toLowerCase();
    this.documentRefs = [];
    this.left = null;
    this.right = null;
  }

  addDocumentReference(documentId: string, position: number): void {
    const existing = this.documentRefs.find(ref => ref.documentId === documentId);
    if (existing) {
      existing.positions.push(position);
      existing.frequency++;
    } else {
      this.documentRefs.push({
        documentId,
        positions: [position],
        frequency: 1
      });
    }
  }
}

export class BinarySearchTree {
  root: BSTNode | null;
  private nodeCount: number;

  constructor() {
    this.root = null;
    this.nodeCount = 0;
  }

  /**
   * Insert a word into the BST
   * Time Complexity: O(log n) average, O(n) worst case
   */
  insert(word: string, documentId: string, position: number): void {
    const normalizedWord = word.toLowerCase();
    
    if (!this.root) {
      this.root = new BSTNode(normalizedWord);
      this.root.addDocumentReference(documentId, position);
      this.nodeCount++;
      return;
    }

    this._insertNode(this.root, normalizedWord, documentId, position);
  }

  private _insertNode(
    node: BSTNode, 
    word: string, 
    documentId: string, 
    position: number
  ): void {
    if (word === node.word) {
      // Word already exists, add document reference
      node.addDocumentReference(documentId, position);
      return;
    }

    if (word < node.word) {
      if (node.left === null) {
        node.left = new BSTNode(word);
        node.left.addDocumentReference(documentId, position);
        this.nodeCount++;
      } else {
        this._insertNode(node.left, word, documentId, position);
      }
    } else {
      if (node.right === null) {
        node.right = new BSTNode(word);
        node.right.addDocumentReference(documentId, position);
        this.nodeCount++;
      } else {
        this._insertNode(node.right, word, documentId, position);
      }
    }
  }

  /**
   * Search for a word in the BST
   * Time Complexity: O(log n) average, O(n) worst case
   */
  search(word: string): BSTNode | null {
    const normalizedWord = word.toLowerCase();
    return this._searchNode(this.root, normalizedWord);
  }

  private _searchNode(node: BSTNode | null, word: string): BSTNode | null {
    if (node === null) {
      return null;
    }

    if (word === node.word) {
      return node;
    }

    if (word < node.word) {
      return this._searchNode(node.left, word);
    } else {
      return this._searchNode(node.right, word);
    }
  }

  /**
   * Find all words with a given prefix (for autocomplete/suggestions)
   * Time Complexity: O(log n + k) where k is the number of matching words
   */
  findWordsWithPrefix(prefix: string): string[] {
    const normalizedPrefix = prefix.toLowerCase();
    const results: string[] = [];
    this._findPrefixWords(this.root, normalizedPrefix, results);
    return results;
  }

  private _findPrefixWords(
    node: BSTNode | null, 
    prefix: string, 
    results: string[]
  ): void {
    if (node === null) return;

    if (node.word.startsWith(prefix)) {
      results.push(node.word);
      // Check both subtrees as there might be other words with this prefix
      this._findPrefixWords(node.left, prefix, results);
      this._findPrefixWords(node.right, prefix, results);
    } else if (prefix < node.word) {
      this._findPrefixWords(node.left, prefix, results);
    } else {
      this._findPrefixWords(node.right, prefix, results);
    }
  }

  /**
   * Get all words in sorted order (in-order traversal)
   * Time Complexity: O(n)
   */
  getAllWordsSorted(): string[] {
    const words: string[] = [];
    this._inOrderTraversal(this.root, words);
    return words;
  }

  private _inOrderTraversal(node: BSTNode | null, words: string[]): void {
    if (node === null) return;
    
    this._inOrderTraversal(node.left, words);
    words.push(node.word);
    this._inOrderTraversal(node.right, words);
  }

  /**
   * Get the most frequent words across all documents
   * Time Complexity: O(n)
   */
  getMostFrequentWords(limit: number = 10): Array<{ word: string; totalFrequency: number }> {
    const wordFrequencies: Array<{ word: string; totalFrequency: number }> = [];
    this._collectWordFrequencies(this.root, wordFrequencies);
    
    // Sort by frequency and return top N
    return wordFrequencies
      .sort((a, b) => b.totalFrequency - a.totalFrequency)
      .slice(0, limit);
  }

  private _collectWordFrequencies(
    node: BSTNode | null, 
    frequencies: Array<{ word: string; totalFrequency: number }>
  ): void {
    if (node === null) return;

    const totalFreq = node.documentRefs.reduce((sum, ref) => sum + ref.frequency, 0);
    frequencies.push({ word: node.word, totalFrequency: totalFreq });

    this._collectWordFrequencies(node.left, frequencies);
    this._collectWordFrequencies(node.right, frequencies);
  }

  /**
   * Find documents containing a specific word
   * Time Complexity: O(log n) for search + O(1) for retrieval
   */
  findDocumentsContainingWord(word: string): DocumentReference[] {
    const node = this.search(word);
    return node ? node.documentRefs : [];
  }

  /**
   * Get statistics about the index
   */
  getStats(): { totalWords: number; totalNodes: number } {
    return {
      totalWords: this.nodeCount,
      totalNodes: this.nodeCount
    };
  }

  /**
   * Clear the entire tree
   */
  clear(): void {
    this.root = null;
    this.nodeCount = 0;
  }
}

/**
 * Index a document's content into the BST
 * Tokenizes the text and inserts each word with its position
 */
export function indexDocument(
  bst: BinarySearchTree, 
  documentId: string, 
  content: string
): void {
  // Tokenize the content (simple word extraction)
  const words = content.toLowerCase().match(/\b[a-z]+\b/g) || [];
  
  words.forEach((word, index) => {
    // Filter out very short words and common stop words
    if (word.length > 2 && !isStopWord(word)) {
      bst.insert(word, documentId, index);
    }
  });
}

/**
 * Basic stop words filter (common words to exclude from indexing)
 */
function isStopWord(word: string): boolean {
  const stopWords = new Set([
    'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her',
    'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how',
    'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did',
    'its', 'let', 'put', 'say', 'she', 'too', 'use', 'had', 'may', 'been',
    'from', 'have', 'that', 'with', 'they', 'this', 'will', 'your', 'said'
  ]);
  return stopWords.has(word);
}
