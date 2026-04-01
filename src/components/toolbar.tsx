import type { DecisionChain } from "../types";

type Mode = "select" | "add-node" | "add-edge";

type Props = {
  readonly chains: readonly DecisionChain[];
  readonly activeChainId: string | null;
  readonly mode: Mode;
  readonly onModeChange: (mode: Mode) => void;
  readonly onSelectChain: (id: string) => void;
  readonly onAddChain: () => void;
  readonly onDeleteChain: () => void;
  readonly onRenameChain: () => void;
};

function ModeButton({
  active,
  onClick,
  children,
  shortcut,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  shortcut: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
        active
          ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
          : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-transparent"
      }`}
    >
      {children}
      <kbd className="text-[9px] text-zinc-600 bg-zinc-800 px-1 rounded">
        {shortcut}
      </kbd>
    </button>
  );
}

export function Toolbar({
  chains,
  activeChainId,
  mode,
  onModeChange,
  onSelectChain,
  onAddChain,
  onDeleteChain,
  onRenameChain,
}: Props) {
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-[#0f0f18] border-b border-zinc-800">
      <div className="flex items-center gap-6">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-indigo-500/20 flex items-center justify-center">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-indigo-400"
            >
              <circle cx="6" cy="6" r="3" />
              <circle cx="18" cy="18" r="3" />
              <circle cx="18" cy="6" r="3" />
              <path d="M9 6h6M6 9v6" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-zinc-200">
            Markov Advisor
          </span>
        </div>

        {/* Mode buttons */}
        <div className="flex items-center gap-1">
          <ModeButton
            active={mode === "select"}
            onClick={() => onModeChange("select")}
            shortcut="V"
          >
            Select
          </ModeButton>
          <ModeButton
            active={mode === "add-node"}
            onClick={() => onModeChange("add-node")}
            shortcut="N"
          >
            Add Node
          </ModeButton>
          <ModeButton
            active={mode === "add-edge"}
            onClick={() => onModeChange("add-edge")}
            shortcut="E"
          >
            Connect
          </ModeButton>
        </div>
      </div>

      {/* Chain selector */}
      <div className="flex items-center gap-2">
        <select
          value={activeChainId ?? ""}
          onChange={(e) => onSelectChain(e.target.value)}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
        >
          {chains.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          onClick={onRenameChain}
          className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded hover:bg-zinc-800 transition"
          title="Rename chain"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        <button
          onClick={onAddChain}
          className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded hover:bg-zinc-800 transition"
          title="New chain"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button
          onClick={onDeleteChain}
          className="text-zinc-500 hover:text-red-400 p-1.5 rounded hover:bg-zinc-800 transition"
          title="Delete chain"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3,6 5,6 21,6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>
    </div>
  );
}
