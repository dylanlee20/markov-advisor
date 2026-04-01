import type { DecisionNode } from "../types";
import { computeNodeEV, computeNodeRisk, confidenceColor, formatCurrency, riskLabel } from "../lib/calculations";

type Props = {
  readonly node: DecisionNode;
  readonly onUpdate: (updates: Partial<Omit<DecisionNode, "id" | "createdAt">>) => void;
  readonly onDelete: () => void;
};

export function NodeEditor({ node, onUpdate, onDelete }: Props) {
  const ev = computeNodeEV(node);
  const risk = computeNodeRisk(node);
  const color = confidenceColor(node.confidence);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wide">
          Edit Node
        </h3>
        <button
          onClick={onDelete}
          className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-400/10 transition"
        >
          Delete
        </button>
      </div>

      {/* Label */}
      <div>
        <label className="block text-xs text-zinc-500 mb-1">Label</label>
        <input
          type="text"
          value={node.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
          placeholder="Decision name..."
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs text-zinc-500 mb-1">Description</label>
        <textarea
          value={node.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500 transition resize-none"
          rows={3}
          placeholder="What is this decision about?"
        />
      </div>

      {/* Confidence */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs text-zinc-500">Confidence</label>
          <span className="text-sm font-mono font-bold" style={{ color }}>
            {node.confidence}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={node.confidence}
          onChange={(e) => onUpdate({ confidence: Number(e.target.value) })}
          className="w-full accent-indigo-500"
        />
        <div className="flex justify-between text-[10px] text-zinc-600 mt-0.5">
          <span>Unlikely</span>
          <span>Certain</span>
        </div>
      </div>

      {/* Values */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-zinc-500 mb-1">
            Best Case ($)
          </label>
          <input
            type="number"
            value={node.bestCaseValue || ""}
            onChange={(e) =>
              onUpdate({ bestCaseValue: Number(e.target.value) || 0 })
            }
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-green-400 focus:outline-none focus:border-indigo-500 transition"
            placeholder="0"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-500 mb-1">
            Worst Case ($)
          </label>
          <input
            type="number"
            value={node.worstCaseValue || ""}
            onChange={(e) =>
              onUpdate({ worstCaseValue: Number(e.target.value) || 0 })
            }
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-red-400 focus:outline-none focus:border-indigo-500 transition"
            placeholder="0"
          />
        </div>
      </div>

      {/* Computed metrics */}
      <div className="bg-zinc-800/50 rounded-lg p-3 space-y-2 border border-zinc-700/50">
        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">Expected Value</span>
          <span className="font-mono font-bold text-zinc-200">
            {formatCurrency(ev)}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">Risk Score</span>
          <span
            className="font-mono font-bold"
            style={{ color: confidenceColor(100 - risk) }}
          >
            {risk}/100 — {riskLabel(risk)}
          </span>
        </div>
      </div>
    </div>
  );
}
