export type DecisionNode = {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly confidence: number; // 0-100
  readonly bestCaseValue: number;
  readonly worstCaseValue: number;
  readonly position: { readonly x: number; readonly y: number };
  readonly createdAt: string;
};

export type DecisionEdge = {
  readonly id: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly probability: number; // 0-1
  readonly label: string;
};

export type DecisionChain = {
  readonly id: string;
  readonly name: string;
  readonly nodes: readonly DecisionNode[];
  readonly edges: readonly DecisionEdge[];
  readonly updatedAt: string;
};

export type NodeMetrics = {
  readonly nodeId: string;
  readonly expectedValue: number;
  readonly riskScore: number; // 0-100, higher = riskier
};

export type ChainAnalysis = {
  readonly totalExpectedValue: number;
  readonly overallConfidence: number;
  readonly criticalPath: readonly string[];
  readonly weakestLinks: readonly string[];
  readonly chainProbability: number;
  readonly nodeMetrics: readonly NodeMetrics[];
};

// Factory functions — always return new objects

export function createNode(
  label: string,
  position: { x: number; y: number }
): DecisionNode {
  return {
    id: crypto.randomUUID(),
    label,
    description: "",
    confidence: 50,
    bestCaseValue: 0,
    worstCaseValue: 0,
    position: { x: position.x, y: position.y },
    createdAt: new Date().toISOString(),
  };
}

export function createEdge(sourceId: string, targetId: string): DecisionEdge {
  return {
    id: crypto.randomUUID(),
    sourceId,
    targetId,
    probability: 0.5,
    label: "",
  };
}

export function createChain(name: string): DecisionChain {
  return {
    id: crypto.randomUUID(),
    name,
    nodes: [],
    edges: [],
    updatedAt: new Date().toISOString(),
  };
}

export function updateNode(
  chain: DecisionChain,
  nodeId: string,
  updates: Partial<Omit<DecisionNode, "id" | "createdAt">>
): DecisionChain {
  return {
    ...chain,
    nodes: chain.nodes.map((n) =>
      n.id === nodeId ? { ...n, ...updates } : n
    ),
    updatedAt: new Date().toISOString(),
  };
}

export function updateEdge(
  chain: DecisionChain,
  edgeId: string,
  updates: Partial<Omit<DecisionEdge, "id">>
): DecisionChain {
  return {
    ...chain,
    edges: chain.edges.map((e) =>
      e.id === edgeId ? { ...e, ...updates } : e
    ),
    updatedAt: new Date().toISOString(),
  };
}

export function addNode(
  chain: DecisionChain,
  node: DecisionNode
): DecisionChain {
  return {
    ...chain,
    nodes: [...chain.nodes, node],
    updatedAt: new Date().toISOString(),
  };
}

export function addEdge(
  chain: DecisionChain,
  edge: DecisionEdge
): DecisionChain {
  return {
    ...chain,
    edges: [...chain.edges, edge],
    updatedAt: new Date().toISOString(),
  };
}

export function removeNode(
  chain: DecisionChain,
  nodeId: string
): DecisionChain {
  return {
    ...chain,
    nodes: chain.nodes.filter((n) => n.id !== nodeId),
    edges: chain.edges.filter(
      (e) => e.sourceId !== nodeId && e.targetId !== nodeId
    ),
    updatedAt: new Date().toISOString(),
  };
}

export function removeEdge(
  chain: DecisionChain,
  edgeId: string
): DecisionChain {
  return {
    ...chain,
    edges: chain.edges.filter((e) => e.id !== edgeId),
    updatedAt: new Date().toISOString(),
  };
}
