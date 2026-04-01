import type { ChainAnalysis, DecisionChain } from "../types";
import { formatCurrency, confidenceColor, riskLabel } from "../lib/calculations";

type Props = {
  readonly analysis: ChainAnalysis;
  readonly chain: DecisionChain;
};

function MetricCard({
  label,
  value,
  color,
  sub,
}: {
  label: string;
  value: string;
  color?: string;
  sub?: string;
}) {
  return (
    <div className="bg-zinc-800/50 rounded-lg p-3 border border-zinc-700/50">
      <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="text-lg font-mono font-bold" style={{ color }}>
        {value}
      </div>
      {sub && <div className="text-[10px] text-zinc-500 mt-0.5">{sub}</div>}
    </div>
  );
}

export function ChainSummary({ analysis, chain }: Props) {
  const nodeMap = new Map(chain.nodes.map((n) => [n.id, n]));
  const avgRisk =
    analysis.nodeMetrics.length > 0
      ? analysis.nodeMetrics.reduce((s, m) => s + m.riskScore, 0) /
        analysis.nodeMetrics.length
      : 0;

  if (chain.nodes.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-zinc-500 text-sm">No nodes yet</div>
        <div className="text-zinc-600 text-xs mt-1">
          Switch to "Add Node" mode and click the canvas
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wide">
        Chain Analysis
      </h3>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-2">
        <MetricCard
          label="Expected Value"
          value={formatCurrency(analysis.totalExpectedValue)}
          color={analysis.totalExpectedValue >= 0 ? "#22c55e" : "#ef4444"}
        />
        <MetricCard
          label="Confidence"
          value={`${analysis.overallConfidence.toFixed(0)}%`}
          color={confidenceColor(analysis.overallConfidence)}
        />
        <MetricCard
          label="Chain Probability"
          value={`${(analysis.chainProbability * 100).toFixed(1)}%`}
          color={confidenceColor(analysis.chainProbability * 100)}
          sub="Product of all transitions"
        />
        <MetricCard
          label="Risk Assessment"
          value={riskLabel(avgRisk)}
          color={confidenceColor(100 - avgRisk)}
          sub={`Score: ${avgRisk.toFixed(0)}/100`}
        />
      </div>

      {/* Critical path */}
      {analysis.criticalPath.length > 0 && (
        <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3">
          <div className="text-[10px] text-green-400/70 uppercase tracking-wider mb-2">
            Critical Path (Highest EV)
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {analysis.criticalPath.map((nodeId, i) => {
              const node = nodeMap.get(nodeId);
              return (
                <span key={nodeId} className="flex items-center gap-1">
                  <span className="px-2 py-0.5 bg-green-500/10 border border-green-500/20 rounded text-xs text-green-300">
                    {node?.label ?? "?"}
                  </span>
                  {i < analysis.criticalPath.length - 1 && (
                    <span className="text-green-500/40 text-xs">→</span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Weakest links */}
      {analysis.weakestLinks.length > 0 && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-3">
          <div className="text-[10px] text-red-400/70 uppercase tracking-wider mb-2">
            Weakest Links (≤40% confidence)
          </div>
          <div className="space-y-1">
            {analysis.weakestLinks.map((nodeId) => {
              const node = nodeMap.get(nodeId);
              if (!node) return null;
              return (
                <div
                  key={nodeId}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-red-300">{node.label}</span>
                  <span
                    className="font-mono font-bold"
                    style={{ color: confidenceColor(node.confidence) }}
                  >
                    {node.confidence}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Node breakdown */}
      <div>
        <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-2">
          All Nodes
        </div>
        <div className="space-y-1">
          {analysis.nodeMetrics.map((m) => {
            const node = nodeMap.get(m.nodeId);
            if (!node) return null;
            return (
              <div
                key={m.nodeId}
                className="flex items-center justify-between text-xs bg-zinc-800/30 rounded px-2 py-1.5"
              >
                <span className="text-zinc-300 truncate max-w-[120px]">
                  {node.label}
                </span>
                <div className="flex items-center gap-3">
                  <span
                    className="font-mono"
                    style={{ color: confidenceColor(node.confidence) }}
                  >
                    {node.confidence}%
                  </span>
                  <span className="font-mono text-zinc-400">
                    {formatCurrency(m.expectedValue)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
