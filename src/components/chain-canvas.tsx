import { useRef, useState, useCallback, type PointerEvent } from "react";
import type { DecisionChain, DecisionNode, DecisionEdge } from "../types";
import { computeNodeEV, confidenceColor, formatCurrency } from "../lib/calculations";

type Mode = "select" | "add-node" | "add-edge";

type Props = {
  readonly chain: DecisionChain;
  readonly selectedNodeId: string | null;
  readonly selectedEdgeId: string | null;
  readonly criticalPath: readonly string[];
  readonly weakestLinks: readonly string[];
  readonly mode: Mode;
  readonly onSelectNode: (id: string | null) => void;
  readonly onSelectEdge: (id: string | null) => void;
  readonly onAddNode: (position: { x: number; y: number }) => void;
  readonly onMoveNode: (nodeId: string, position: { x: number; y: number }) => void;
  readonly onAddEdge: (sourceId: string, targetId: string) => void;
};

const NODE_W = 200;
const NODE_H = 80;

function getEdgePath(
  source: DecisionNode,
  target: DecisionNode
): string {
  const sx = source.position.x + NODE_W;
  const sy = source.position.y + NODE_H / 2;
  const tx = target.position.x;
  const ty = target.position.y + NODE_H / 2;
  const dx = Math.abs(tx - sx) * 0.5;
  return `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
}

function getEdgeMidpoint(
  source: DecisionNode,
  target: DecisionNode
): { x: number; y: number } {
  return {
    x: (source.position.x + NODE_W + target.position.x) / 2,
    y: (source.position.y + target.position.y + NODE_H) / 2,
  };
}

export function ChainCanvas({
  chain,
  selectedNodeId,
  selectedEdgeId,
  criticalPath,
  weakestLinks,
  mode,
  onSelectNode,
  onSelectEdge,
  onAddNode,
  onMoveNode,
  onAddEdge,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState<{
    type: "node" | "pan";
    nodeId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [edgeSource, setEdgeSource] = useState<string | null>(null);

  const nodeMap = new Map(chain.nodes.map((n) => [n.id, n]));
  const criticalSet = new Set(criticalPath);
  const weakSet = new Set(weakestLinks);

  const svgPoint = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  const handleCanvasPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest("[data-node]") || (e.target as Element).closest("[data-edge]")) return;

    if (mode === "add-node") {
      const pos = svgPoint(e.clientX, e.clientY);
      onAddNode({ x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 });
      return;
    }

    if (mode === "select") {
      onSelectNode(null);
      onSelectEdge(null);
      setDragging({
        type: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      });
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }
  };

  const handleNodePointerDown = (e: PointerEvent, nodeId: string) => {
    e.stopPropagation();

    if (mode === "add-edge") {
      if (edgeSource === null) {
        setEdgeSource(nodeId);
      } else if (edgeSource !== nodeId) {
        onAddEdge(edgeSource, nodeId);
        setEdgeSource(null);
      }
      return;
    }

    onSelectNode(nodeId);
    onSelectEdge(null);

    const node = nodeMap.get(nodeId);
    if (!node) return;

    setDragging({
      type: "node",
      nodeId,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.position.x,
      origY: node.position.y,
    });
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const dx = (e.clientX - dragging.startX) / zoom;
    const dy = (e.clientY - dragging.startY) / zoom;

    if (dragging.type === "pan") {
      setPan({ x: dragging.origX + dx * zoom, y: dragging.origY + dy * zoom });
    } else if (dragging.type === "node" && dragging.nodeId) {
      onMoveNode(dragging.nodeId, {
        x: dragging.origX + dx,
        y: dragging.origY + dy,
      });
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom((z) => Math.min(3, Math.max(0.2, z * delta)));
  };

  const handleEdgeClick = (e: React.MouseEvent, edgeId: string) => {
    e.stopPropagation();
    onSelectEdge(edgeId);
    onSelectNode(null);
  };

  return (
    <svg
      ref={svgRef}
      className="w-full h-full bg-[#0a0a0f] cursor-crosshair"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      style={{ touchAction: "none" }}
    >
      <defs>
        <marker
          id="arrowhead"
          markerWidth="10"
          markerHeight="7"
          refX="10"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#555" />
        </marker>
        <marker
          id="arrowhead-critical"
          markerWidth="10"
          markerHeight="7"
          refX="10"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#22c55e" />
        </marker>
      </defs>

      <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
        {/* Edges */}
        {chain.edges.map((edge) => {
          const source = nodeMap.get(edge.sourceId);
          const target = nodeMap.get(edge.targetId);
          if (!source || !target) return null;

          const isCritical =
            criticalSet.has(edge.sourceId) && criticalSet.has(edge.targetId);
          const isSelected = selectedEdgeId === edge.id;
          const mid = getEdgeMidpoint(source, target);

          return (
            <g key={edge.id} data-edge>
              <path
                d={getEdgePath(source, target)}
                fill="none"
                stroke={isSelected ? "#818cf8" : isCritical ? "#22c55e" : "#444"}
                strokeWidth={isSelected ? 3 : 2}
                markerEnd={
                  isCritical
                    ? "url(#arrowhead-critical)"
                    : "url(#arrowhead)"
                }
                className="cursor-pointer"
                onClick={(e) => handleEdgeClick(e, edge.id)}
              />
              {/* Hit area for easier clicking */}
              <path
                d={getEdgePath(source, target)}
                fill="none"
                stroke="transparent"
                strokeWidth={12}
                className="cursor-pointer"
                onClick={(e) => handleEdgeClick(e, edge.id)}
              />
              <text
                x={mid.x}
                y={mid.y - 8}
                textAnchor="middle"
                fill="#888"
                fontSize={11}
                className="pointer-events-none select-none"
              >
                {(edge.probability * 100).toFixed(0)}%
                {edge.label ? ` · ${edge.label}` : ""}
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {chain.nodes.map((node) => {
          const isSelected = selectedNodeId === node.id;
          const isCritical = criticalSet.has(node.id);
          const isWeak = weakSet.has(node.id);
          const ev = computeNodeEV(node);
          const color = confidenceColor(node.confidence);

          return (
            <g
              key={node.id}
              data-node
              transform={`translate(${node.position.x}, ${node.position.y})`}
              onPointerDown={(e) => handleNodePointerDown(e, node.id)}
              className="cursor-grab active:cursor-grabbing"
            >
              {/* Glow for critical path */}
              {isCritical && (
                <rect
                  x={-4}
                  y={-4}
                  width={NODE_W + 8}
                  height={NODE_H + 8}
                  rx={14}
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth={2}
                  opacity={0.3}
                />
              )}
              {/* Pulse for weak links */}
              {isWeak && (
                <rect
                  x={-4}
                  y={-4}
                  width={NODE_W + 8}
                  height={NODE_H + 8}
                  rx={14}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={2}
                  opacity={0.5}
                  strokeDasharray="6 3"
                />
              )}
              {/* Node body */}
              <rect
                width={NODE_W}
                height={NODE_H}
                rx={10}
                fill={isSelected ? "#1e1e2e" : "#141420"}
                stroke={isSelected ? "#818cf8" : color}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              {/* Label */}
              <text
                x={NODE_W / 2}
                y={24}
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize={13}
                fontWeight={600}
                className="select-none pointer-events-none"
              >
                {node.label.length > 22
                  ? node.label.slice(0, 20) + "..."
                  : node.label}
              </text>
              {/* Confidence badge */}
              <rect
                x={8}
                y={40}
                width={40}
                height={18}
                rx={9}
                fill={color}
                opacity={0.15}
              />
              <text
                x={28}
                y={53}
                textAnchor="middle"
                fill={color}
                fontSize={10}
                fontWeight={700}
                className="select-none pointer-events-none"
              >
                {node.confidence}%
              </text>
              {/* EV */}
              <text
                x={NODE_W - 12}
                y={53}
                textAnchor="end"
                fill="#94a3b8"
                fontSize={10}
                className="select-none pointer-events-none"
              >
                EV: {formatCurrency(ev)}
              </text>
              {/* Edge source indicator */}
              {mode === "add-edge" && edgeSource === node.id && (
                <circle
                  cx={NODE_W}
                  cy={NODE_H / 2}
                  r={6}
                  fill="#818cf8"
                  className="animate-pulse"
                />
              )}
            </g>
          );
        })}

        {/* Empty state */}
        {chain.nodes.length === 0 && (
          <text
            x={400}
            y={300}
            textAnchor="middle"
            fill="#555"
            fontSize={16}
          >
            Click anywhere to add your first decision node
          </text>
        )}
      </g>
    </svg>
  );
}
