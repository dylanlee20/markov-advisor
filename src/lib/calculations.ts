import type {
  DecisionNode,
  DecisionEdge,
  DecisionChain,
  NodeMetrics,
  ChainAnalysis,
} from "../types";

export function computeNodeEV(node: DecisionNode): number {
  const p = node.confidence / 100;
  return p * node.bestCaseValue + (1 - p) * node.worstCaseValue;
}

export function computeNodeRisk(node: DecisionNode): number {
  const spread = Math.abs(node.bestCaseValue - node.worstCaseValue);
  const ev = computeNodeEV(node);
  if (ev === 0 && spread === 0) return 0;
  const maxRef = Math.max(Math.abs(ev), spread, 1);
  return Math.min(100, Math.round((spread / maxRef) * (1 - node.confidence / 100) * 100));
}

function getRootNodes(
  nodes: readonly DecisionNode[],
  edges: readonly DecisionEdge[]
): readonly DecisionNode[] {
  const targetIds = new Set(edges.map((e) => e.targetId));
  return nodes.filter((n) => !targetIds.has(n.id));
}

function getLeafNodes(
  nodes: readonly DecisionNode[],
  edges: readonly DecisionEdge[]
): readonly DecisionNode[] {
  const sourceIds = new Set(edges.map((e) => e.sourceId));
  return nodes.filter((n) => !sourceIds.has(n.id));
}

export function findAllPaths(
  nodes: readonly DecisionNode[],
  edges: readonly DecisionEdge[]
): readonly string[][] {
  if (nodes.length === 0) return [];

  const adjacency = new Map<string, readonly DecisionEdge[]>();
  for (const edge of edges) {
    const existing = adjacency.get(edge.sourceId) ?? [];
    adjacency.set(edge.sourceId, [...existing, edge]);
  }

  const roots = getRootNodes(nodes, edges);
  const startNodes = roots.length > 0 ? roots : [nodes[0]];
  const paths: string[][] = [];

  function dfs(nodeId: string, currentPath: string[], visited: Set<string>) {
    const newPath = [...currentPath, nodeId];
    const newVisited = new Set(visited);
    newVisited.add(nodeId);

    const outEdges = adjacency.get(nodeId) ?? [];
    const unvisitedEdges = outEdges.filter((e) => !newVisited.has(e.targetId));

    if (unvisitedEdges.length === 0) {
      paths.push(newPath);
      return;
    }

    for (const edge of unvisitedEdges) {
      dfs(edge.targetId, newPath, newVisited);
    }
  }

  for (const root of startNodes) {
    dfs(root.id, [], new Set());
  }

  return paths;
}

export function computePathEV(
  path: readonly string[],
  nodes: readonly DecisionNode[],
  edges: readonly DecisionEdge[]
): number {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  let totalEV = 0;
  let cumulativeProbability = 1;

  for (let i = 0; i < path.length; i++) {
    const node = nodeMap.get(path[i]);
    if (!node) continue;

    const nodeEV = computeNodeEV(node);
    totalEV += nodeEV * cumulativeProbability;

    if (i < path.length - 1) {
      const edge = edges.find(
        (e) => e.sourceId === path[i] && e.targetId === path[i + 1]
      );
      const edgeProb = edge?.probability ?? 1;
      cumulativeProbability *= edgeProb * (node.confidence / 100);
    }
  }

  return totalEV;
}

export function computePathProbability(
  path: readonly string[],
  nodes: readonly DecisionNode[],
  edges: readonly DecisionEdge[]
): number {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  let probability = 1;

  for (let i = 0; i < path.length; i++) {
    const node = nodeMap.get(path[i]);
    if (!node) continue;

    probability *= node.confidence / 100;

    if (i < path.length - 1) {
      const edge = edges.find(
        (e) => e.sourceId === path[i] && e.targetId === path[i + 1]
      );
      probability *= edge?.probability ?? 1;
    }
  }

  return probability;
}

export function findCriticalPath(
  nodes: readonly DecisionNode[],
  edges: readonly DecisionEdge[]
): readonly string[] {
  const paths = findAllPaths(nodes, edges);
  if (paths.length === 0) return nodes.length > 0 ? [nodes[0].id] : [];

  let bestPath: readonly string[] = paths[0];
  let bestEV = -Infinity;

  for (const path of paths) {
    const ev = computePathEV(path, nodes, edges);
    if (ev > bestEV) {
      bestEV = ev;
      bestPath = path;
    }
  }

  return bestPath;
}

export function findWeakestLinks(
  nodes: readonly DecisionNode[],
  threshold: number = 40
): readonly string[] {
  return nodes
    .filter((n) => n.confidence <= threshold)
    .sort((a, b) => a.confidence - b.confidence)
    .map((n) => n.id);
}

export function analyzeChain(chain: DecisionChain): ChainAnalysis {
  const { nodes, edges } = chain;

  if (nodes.length === 0) {
    return {
      totalExpectedValue: 0,
      overallConfidence: 0,
      criticalPath: [],
      weakestLinks: [],
      chainProbability: 0,
      nodeMetrics: [],
    };
  }

  const nodeMetrics: NodeMetrics[] = nodes.map((node) => ({
    nodeId: node.id,
    expectedValue: computeNodeEV(node),
    riskScore: computeNodeRisk(node),
  }));

  const criticalPath = findCriticalPath(nodes, edges);
  const weakestLinks = findWeakestLinks(nodes);
  const chainProbability =
    criticalPath.length > 0
      ? computePathProbability(criticalPath, nodes, edges)
      : 0;

  const totalExpectedValue =
    criticalPath.length > 0 ? computePathEV(criticalPath, nodes, edges) : 0;

  const overallConfidence =
    nodes.length > 0
      ? nodes.reduce((sum, n) => sum + n.confidence, 0) / nodes.length
      : 0;

  return {
    totalExpectedValue,
    overallConfidence,
    criticalPath,
    weakestLinks,
    chainProbability,
    nodeMetrics,
  };
}

export function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function confidenceColor(confidence: number): string {
  if (confidence >= 70) return "#22c55e"; // green
  if (confidence >= 40) return "#eab308"; // yellow
  return "#ef4444"; // red
}

export function riskLabel(score: number): string {
  if (score <= 20) return "Low Risk";
  if (score <= 50) return "Moderate Risk";
  if (score <= 75) return "High Risk";
  return "Critical Risk";
}
