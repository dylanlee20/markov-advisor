import type { DecisionEdge } from "../types";

type Props = {
  readonly edge: DecisionEdge;
  readonly sourceName: string;
  readonly targetName: string;
  readonly onUpdate: (updates: Partial<Omit<DecisionEdge, "id">>) => void;
  readonly onDelete: () => void;
};

export function EdgeEditor({
  edge,
  sourceName,
  targetName,
  onUpdate,
  onDelete,
}: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wide">
          Edit Connection
        </h3>
        <button
          onClick={onDelete}
          className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-400/10 transition"
        >
          Delete
        </button>
      </div>

      {/* Connection info */}
      <div className="bg-zinc-800/50 rounded-lg p-3 border border-zinc-700/50">
        <div className="flex items-center gap-2 text-sm text-zinc-300">
          <span className="px-2 py-0.5 bg-zinc-700 rounded text-xs">
            {sourceName}
          </span>
          <span className="text-zinc-500">→</span>
          <span className="px-2 py-0.5 bg-zinc-700 rounded text-xs">
            {targetName}
          </span>
        </div>
      </div>

      {/* Probability */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs text-zinc-500">
            Transition Probability
          </label>
          <span className="text-sm font-mono font-bold text-indigo-400">
            {(edge.probability * 100).toFixed(0)}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={edge.probability * 100}
          onChange={(e) =>
            onUpdate({ probability: Number(e.target.value) / 100 })
          }
          className="w-full accent-indigo-500"
        />
        <div className="flex justify-between text-[10px] text-zinc-600 mt-0.5">
          <span>Never</span>
          <span>Always</span>
        </div>
      </div>

      {/* Label */}
      <div>
        <label className="block text-xs text-zinc-500 mb-1">
          Label (optional)
        </label>
        <input
          type="text"
          value={edge.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
          placeholder="e.g., if approved..."
        />
      </div>
    </div>
  );
}
