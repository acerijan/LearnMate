import { AStarContentNavigator, buildNavigationGraph, type ContentNode } from '../algorithms/AStarSearch';

/**
 * Content Navigation Service
 * Manages A* navigators for document content
 */
class ContentNavigationService {
  private navigators: Map<string, AStarContentNavigator>;

  constructor() {
    this.navigators = new Map();
  }

  /**
   * Build navigation graph for a document
   */
  buildGraph(documentId: string, content: string): void {
    const navigator = buildNavigationGraph(documentId, content);
    this.navigators.set(documentId, navigator);
  }

  /**
   * Find optimal path between two sections in a document
   */
  findPath(documentId: string, startSectionId: string, goalSectionId: string): ContentNode[] | null {
    const navigator = this.navigators.get(documentId);
    if (!navigator) {
      throw new Error(`No navigation graph found for document ${documentId}`);
    }
    return navigator.findPath(startSectionId, goalSectionId);
  }

  /**
   * Get suggested next sections from current position
   */
  getSuggestedNext(documentId: string, currentSectionId: string, limit: number = 3): ContentNode[] {
    const navigator = this.navigators.get(documentId);
    if (!navigator) {
      throw new Error(`No navigation graph found for document ${documentId}`);
    }
    return navigator.getSuggestedNext(currentSectionId, limit);
  }

  /**
   * Find sections by keywords
   */
  findSectionsByKeywords(documentId: string, keywords: string[]): ContentNode[] {
    const navigator = this.navigators.get(documentId);
    if (!navigator) {
      throw new Error(`No navigation graph found for document ${documentId}`);
    }
    return navigator.findNodesByKeywords(keywords);
  }

  /**
   * Find all sections within a certain distance
   */
  findSectionsInRange(documentId: string, sectionId: string, maxDistance: number): ContentNode[] {
    const navigator = this.navigators.get(documentId);
    if (!navigator) {
      throw new Error(`No navigation graph found for document ${documentId}`);
    }
    return navigator.findNodesInRange(sectionId, maxDistance);
  }

  /**
   * Get all sections for a document
   */
  getAllSections(documentId: string): ContentNode[] {
    const navigator = this.navigators.get(documentId);
    if (!navigator) {
      throw new Error(`No navigation graph found for document ${documentId}`);
    }
    return navigator.getAllNodes();
  }

  /**
   * Get a specific section
   */
  getSection(documentId: string, sectionId: string): ContentNode | undefined {
    const navigator = this.navigators.get(documentId);
    if (!navigator) {
      throw new Error(`No navigation graph found for document ${documentId}`);
    }
    return navigator.getNode(sectionId);
  }

  /**
   * Remove navigation graph for a document
   */
  removeGraph(documentId: string): void {
    this.navigators.delete(documentId);
  }

  /**
   * Check if a document has a navigation graph
   */
  hasGraph(documentId: string): boolean {
    return this.navigators.has(documentId);
  }

  /**
   * Get total number of documents with navigation graphs
   */
  getGraphCount(): number {
    return this.navigators.size;
  }
}

// Singleton instance
export const contentNavigationService = new ContentNavigationService();
