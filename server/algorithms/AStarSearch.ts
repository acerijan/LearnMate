/**
 * A* Search Algorithm for Content Navigation
 * Academic Project Requirement: Algorithm 2 of 2
 * 
 * This A* implementation helps users navigate through document content efficiently
 * by finding the optimal path through topics, sections, and concepts.
 */

export interface ContentNode {
  id: string;
  title: string;
  content: string;
  position: number; // Position in document (e.g., page number or character offset)
  keywords: string[];
  neighbors: string[]; // IDs of connected nodes (related sections)
}

export interface PathNode {
  node: ContentNode;
  parent: PathNode | null;
  g: number; // Cost from start to this node
  h: number; // Heuristic (estimated cost to goal)
  f: number; // Total cost (g + h)
}

export class AStarContentNavigator {
  private nodes: Map<string, ContentNode>;

  constructor() {
    this.nodes = new Map();
  }

  /**
   * Add a content node to the navigation graph
   */
  addNode(node: ContentNode): void {
    this.nodes.set(node.id, node);
  }

  /**
   * Add a bidirectional connection between two nodes
   */
  addConnection(nodeId1: string, nodeId2: string): void {
    const node1 = this.nodes.get(nodeId1);
    const node2 = this.nodes.get(nodeId2);

    if (node1 && node2) {
      if (!node1.neighbors.includes(nodeId2)) {
        node1.neighbors.push(nodeId2);
      }
      if (!node2.neighbors.includes(nodeId1)) {
        node2.neighbors.push(nodeId1);
      }
    }
  }

  /**
   * Calculate heuristic (estimated distance to goal)
   * ADMISSIBLE & CONSISTENT: Never overestimates and satisfies triangle inequality
   * Uses straight-line distance (position difference) which is consistent with edge costs
   */
  private calculateHeuristic(currentNode: ContentNode, goalNode: ContentNode): number {
    // Position-based heuristic only
    // This is both admissible and consistent because:
    // 1. It never overestimates (actual path >= position distance)
    // 2. It satisfies triangle inequality: h(n) <= cost(n, n') + h(n')
    return Math.abs(currentNode.position - goalNode.position);
  }

  /**
   * Calculate actual cost between two connected nodes
   * Uses position distance only to maintain consistency with heuristic
   */
  private calculateCost(fromNode: ContentNode, toNode: ContentNode): number {
    // Base cost on position distance only
    // This ensures consistency: actual cost >= heuristic difference between any two nodes
    return Math.abs(fromNode.position - toNode.position);
  }

  /**
   * Find the optimal path from start to goal using A* algorithm
   * Time Complexity: O(b^d) where b is branching factor, d is depth
   */
  findPath(startId: string, goalId: string): ContentNode[] | null {
    const startNode = this.nodes.get(startId);
    const goalNode = this.nodes.get(goalId);

    if (!startNode || !goalNode) {
      return null;
    }

    if (startId === goalId) {
      return [startNode];
    }

    const openSet: PathNode[] = [];
    const closedSet = new Set<string>();
    const gScores = new Map<string, number>();

    // Initialize start node
    const startPathNode: PathNode = {
      node: startNode,
      parent: null,
      g: 0,
      h: this.calculateHeuristic(startNode, goalNode),
      f: this.calculateHeuristic(startNode, goalNode)
    };

    openSet.push(startPathNode);
    gScores.set(startId, 0);

    while (openSet.length > 0) {
      // Get node with lowest f score
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift()!;

      // Goal reached
      if (current.node.id === goalId) {
        return this.reconstructPath(current);
      }

      closedSet.add(current.node.id);

      // Explore neighbors
      for (const neighborId of current.node.neighbors) {
        if (closedSet.has(neighborId)) {
          continue;
        }

        const neighbor = this.nodes.get(neighborId);
        if (!neighbor) continue;

        const tentativeG = current.g + this.calculateCost(current.node, neighbor);

        // Check if this path to neighbor is better
        if (!gScores.has(neighborId) || tentativeG < gScores.get(neighborId)!) {
          gScores.set(neighborId, tentativeG);

          const h = this.calculateHeuristic(neighbor, goalNode);
          const pathNode: PathNode = {
            node: neighbor,
            parent: current,
            g: tentativeG,
            h: h,
            f: tentativeG + h
          };

          // Remove any existing entry for this neighbor and add new one
          const existingIndex = openSet.findIndex(n => n.node.id === neighborId);
          if (existingIndex >= 0) {
            openSet.splice(existingIndex, 1);
          }
          openSet.push(pathNode);
        }
      }
    }

    // No path found
    return null;
  }

  /**
   * Reconstruct the path from goal to start
   */
  private reconstructPath(goalPathNode: PathNode): ContentNode[] {
    const path: ContentNode[] = [];
    let current: PathNode | null = goalPathNode;

    while (current !== null) {
      path.unshift(current.node);
      current = current.parent;
    }

    return path;
  }

  /**
   * Find all nodes within a certain distance from a start node
   */
  findNodesInRange(startId: string, maxDistance: number): ContentNode[] {
    const startNode = this.nodes.get(startId);
    if (!startNode) return [];

    const visited = new Set<string>();
    const result: ContentNode[] = [];
    const queue: { node: ContentNode; distance: number }[] = [
      { node: startNode, distance: 0 }
    ];

    while (queue.length > 0) {
      const { node, distance } = queue.shift()!;

      if (visited.has(node.id)) continue;
      visited.add(node.id);

      if (distance <= maxDistance) {
        result.push(node);

        // Add neighbors to queue
        for (const neighborId of node.neighbors) {
          if (!visited.has(neighborId)) {
            const neighbor = this.nodes.get(neighborId);
            if (neighbor) {
              const newDistance = distance + this.calculateCost(node, neighbor);
              queue.push({ node: neighbor, distance: newDistance });
            }
          }
        }
      }
    }

    return result;
  }

  /**
   * Find nodes related to specific keywords
   */
  findNodesByKeywords(keywords: string[]): ContentNode[] {
    const results: ContentNode[] = [];
    const normalizedKeywords = keywords.map(k => k.toLowerCase());

    this.nodes.forEach(node => {
      const matches = node.keywords.filter(k => 
        normalizedKeywords.some(nk => k.toLowerCase().includes(nk))
      );
      if (matches.length > 0) {
        results.push(node);
      }
    });

    // Sort by relevance (number of matching keywords)
    return results.sort((a, b) => {
      const aMatches = a.keywords.filter(k => 
        normalizedKeywords.some(nk => k.toLowerCase().includes(nk))
      ).length;
      const bMatches = b.keywords.filter(k => 
        normalizedKeywords.some(nk => k.toLowerCase().includes(nk))
      ).length;
      return bMatches - aMatches;
    });
  }

  /**
   * Get suggested next nodes based on current position
   */
  getSuggestedNext(currentId: string, limit: number = 3): ContentNode[] {
    const current = this.nodes.get(currentId);
    if (!current) return [];

    const neighbors = current.neighbors
      .map(id => this.nodes.get(id))
      .filter((node): node is ContentNode => node !== undefined);

    // Sort neighbors by relevance (keyword similarity)
    return neighbors
      .sort((a, b) => {
        const aCommon = a.keywords.filter(k => current.keywords.includes(k)).length;
        const bCommon = b.keywords.filter(k => current.keywords.includes(k)).length;
        return bCommon - aCommon;
      })
      .slice(0, limit);
  }

  /**
   * Clear all nodes
   */
  clear(): void {
    this.nodes.clear();
  }

  /**
   * Get total number of nodes
   */
  getNodeCount(): number {
    return this.nodes.size;
  }

  /**
   * Get a node by ID
   */
  getNode(nodeId: string): ContentNode | undefined {
    return this.nodes.get(nodeId);
  }

  /**
   * Get all nodes
   */
  getAllNodes(): ContentNode[] {
    return Array.from(this.nodes.values());
  }
}

/**
 * Build a navigation graph from document content
 * Automatically creates nodes and connections based on document structure
 */
export function buildNavigationGraph(
  documentId: string,
  content: string
): AStarContentNavigator {
  const navigator = new AStarContentNavigator();
  
  // Split content into sections (simple approach: by paragraphs or headings)
  const sections = content.split(/\n\n+/);
  
  const nodes: ContentNode[] = sections.map((section, index) => {
    // Extract keywords (simple: most frequent words)
    const words = section.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
    const wordFreq = new Map<string, number>();
    words.forEach(word => {
      wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
    });
    
    const keywords = Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);

    return {
      id: `${documentId}_section_${index}`,
      title: section.substring(0, 50).trim() + (section.length > 50 ? '...' : ''),
      content: section,
      position: index,
      keywords,
      neighbors: []
    };
  });

  // Add nodes to navigator
  nodes.forEach(node => navigator.addNode(node));

  // Create connections between adjacent sections and semantically similar ones
  nodes.forEach((node, index) => {
    // Connect to adjacent sections
    if (index > 0) {
      navigator.addConnection(node.id, nodes[index - 1].id);
    }
    
    // Connect to semantically similar sections (based on keyword overlap)
    nodes.forEach((otherNode, otherIndex) => {
      if (index !== otherIndex) {
        const commonKeywords = node.keywords.filter(k => 
          otherNode.keywords.includes(k)
        );
        if (commonKeywords.length >= 2) {
          navigator.addConnection(node.id, otherNode.id);
        }
      }
    });
  });

  return navigator;
}
