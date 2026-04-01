import { useState, useEffect, useCallback, useMemo } from "react";
import { useDecisionChains } from "./hooks/use-decision-chains";
import { analyzeChain } from "./lib/calculations";
import {
  createNode,
  createEdge,
  addNode,
  addEdge,
  updateNode,
  updateEdge,
  removeNode,
  removeEdge,
} from "./types";
import { ChainCanvas } from "./components/chain-canvas";
import { NodeEditor } from "./components/node-editor";
import { EdgeEditor } from "./components/edge-editor";
import { ChainSummary } from "./components/chain-summary";
import { Toolbar } from "./components/toolbar";

type Mode = "select" | "add-node" | "add-edge";

export default function App() {
  const {
    chains,
    activeChain,
    activeChainId,
    loaded,
    setActiveChainId,
    saveChain,
    addChain,
    deleteChain,
    renameChain,
  } = useDecisionChains();

  const [mode, setMode] = useState<Mode>("add-node");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const analysis = useMemo(
    () => (activeChain ? analyzeChain(activeChain) : null),
    [activeChain]
  );

  const selectedNode =
    activeChain?.nodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedEdge =
    activeChain?.edges.find((e) => e.id === selectedEdgeId) ?? null;

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      switch (e.key.toLowerCase()) {
        case "v":
          setMode("select");
          break;
        case "n":
          setMode("add-node");
          break;
        case "e":
          setMode("add-edge");
          break;
        case "delete":
        case "backspace":
          if (selectedNodeId && activeChain) {
            saveChain(removeNode(activeChain, selectedNodeId));
            setSelectedNodeId(null);
          } else if (selectedEdgeId && activeChain) {
            saveChain(removeEdge(activeChain, selectedEdgeId));
            setSelectedEdgeId(null);
          }
          break;
        case "escape":
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          break;
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNodeId, selectedEdgeId, activeChain, saveChain]);

  const handleAddNode = useCallback(
    (position: { x: number; y: number }) => {
      if (!activeChain) return;
      const node = createNode("New Decision", position);
      saveChain(addNode(activeChain, node));
      setSelectedNodeId(node.id);
      setMode("select");
    },
    [activeChain, saveChain]
  );

  const handleMoveNode = useCallback(
    (nodeId: string, position: { x: number; y: number }) => {
      if (!activeChain) return;
      saveChain(updateNode(activeChain, nodeId, { position }));
    },
    [activeChain, saveChain]
  );

  const handleAddEdge = useCallback(
    (sourceId: string, targetId: string) => {
      if (!activeChain) return;
      const exists = activeChain.edges.some(
        (e) => e.sourceId === sourceId && e.targetId === targetId
      );
      if (exists) return;
      const edge = createEdge(sourceId, targetId);
      saveChain(addEdge(activeChain, edge));
      setSelectedEdgeId(edge.id);
      setMode("select");
    },
    [activeChain, saveChain]
  );

  const handleUpdateNode = useCallback(
    (updates: Record<string, unknown>) => {
      if (!activeChain || !selectedNodeId) return;
      saveChain(updateNode(activeChain, selectedNodeId, updates));
    },
    [activeChain, selectedNodeId, saveChain]
  );

  const handleUpdateEdge = useCallback(
    (updates: Record<string, unknown>) => {
      if (!activeChain || !selectedEdgeId) return;
      saveChain(updateEdge(activeChain, selectedEdgeId, updates));
    },
    [activeChain, selectedEdgeId, saveChain]
  );

  const handleDeleteNode = useCallback(() => {
    if (!activeChain || !selectedNodeId) return;
    saveChain(removeNode(activeChain, selectedNodeId));
    setSelectedNodeId(null);
  }, [activeChain, selectedNodeId, saveChain]);

  const handleDeleteEdge = useCallback(() => {
    if (!activeChain || !selectedEdgeId) return;
    saveChain(removeEdge(activeChain, selectedEdgeId));
    setSelectedEdgeId(null);
  }, [activeChain, selectedEdgeId, saveChain]);

  const handleAddChain = useCallback(() => {
    const name = prompt("Chain name:");
    if (name?.trim()) addChain(name.trim());
  }, [addChain]);

  const handleRenameChain = useCallback(() => {
    if (!activeChainId) return;
    const current = chains.find((c) => c.id === activeChainId);
    const name = prompt("Rename chain:", current?.name);
    if (name?.trim()) renameChain(activeChainId, name.trim());
  }, [activeChainId, chains, renameChain]);

  const handleDeleteChain = useCallback(() => {
    if (!activeChainId) return;
    if (confirm("Delete this chain? This cannot be undone.")) {
      deleteChain(activeChainId);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  }, [activeChainId, deleteChain]);

  if (!loaded) {
    return (
      <div className="h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-zinc-500 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#0a0a0f] text-zinc-200 overflow-hidden">
      <Toolbar
        chains={chains}
        activeChainId={activeChainId}
        mode={mode}
        onModeChange={setMode}
        onSelectChain={setActiveChainId}
        onAddChain={handleAddChain}
        onDeleteChain={handleDeleteChain}
        onRenameChain={handleRenameChain}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Canvas */}
        <div className="flex-1 relative">
          {activeChain && analysis && (
            <ChainCanvas
              chain={activeChain}
              selectedNodeId={selectedNodeId}
              selectedEdgeId={selectedEdgeId}
              criticalPath={analysis.criticalPath}
              weakestLinks={analysis.weakestLinks}
              mode={mode}
              onSelectNode={setSelectedNodeId}
              onSelectEdge={setSelectedEdgeId}
              onAddNode={handleAddNode}
              onMoveNode={handleMoveNode}
              onAddEdge={handleAddEdge}
            />
          )}

          {/* Mode hint */}
          <div className="absolute bottom-4 left-4 text-xs text-zinc-600 bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-zinc-800">
            {mode === "select" &&
              "Click nodes to select, drag to move, scroll to zoom"}
            {mode === "add-node" &&
              "Click canvas to place a new decision node"}
            {mode === "add-edge" &&
              "Click source node, then click target node to connect"}
          </div>
        </div>

        {/* Right panel */}
        <div className="w-72 bg-[#0f0f18] border-l border-zinc-800 overflow-y-auto p-4">
          {selectedNode && (
            <NodeEditor
              node={selectedNode}
              onUpdate={handleUpdateNode}
              onDelete={handleDeleteNode}
            />
          )}

          {selectedEdge && activeChain && (
            <EdgeEditor
              edge={selectedEdge}
              sourceName={
                activeChain.nodes.find((n) => n.id === selectedEdge.sourceId)
                  ?.label ?? "?"
              }
              targetName={
                activeChain.nodes.find((n) => n.id === selectedEdge.targetId)
                  ?.label ?? "?"
              }
              onUpdate={handleUpdateEdge}
              onDelete={handleDeleteEdge}
            />
          )}

          {!selectedNode && !selectedEdge && activeChain && analysis && (
            <ChainSummary analysis={analysis} chain={activeChain} />
          )}
        </div>
      </div>
    </div>
  );
}
