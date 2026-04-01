import { useState, useEffect, useCallback } from "react";
import type { DecisionChain } from "../types";
import { createChain } from "../types";

const STORAGE_KEY = "markov-advisor-chains";
const ACTIVE_KEY = "markov-advisor-active";

function loadChains(): readonly DecisionChain[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as DecisionChain[];
  } catch {
    return [];
  }
}

function saveChains(chains: readonly DecisionChain[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chains));
}

function loadActiveId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}

function saveActiveId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function useDecisionChains() {
  const [chains, setChains] = useState<readonly DecisionChain[]>([]);
  const [activeChainId, setActiveChainIdState] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = loadChains();
    if (stored.length === 0) {
      const initial = createChain("My First Decision Chain");
      setChains([initial]);
      saveChains([initial]);
      setActiveChainIdState(initial.id);
      saveActiveId(initial.id);
    } else {
      setChains(stored);
      const savedActive = loadActiveId();
      const validActive = stored.find((c) => c.id === savedActive);
      setActiveChainIdState(validActive ? savedActive : stored[0].id);
    }
    setLoaded(true);
  }, []);

  const activeChain = chains.find((c) => c.id === activeChainId) ?? null;

  const setActiveChainId = useCallback((id: string) => {
    setActiveChainIdState(id);
    saveActiveId(id);
  }, []);

  const saveChain = useCallback(
    (updated: DecisionChain) => {
      const newChains = chains.map((c) =>
        c.id === updated.id ? updated : c
      );
      setChains(newChains);
      saveChains(newChains);
    },
    [chains]
  );

  const addChain = useCallback(
    (name: string) => {
      const chain = createChain(name);
      const newChains = [...chains, chain];
      setChains(newChains);
      saveChains(newChains);
      setActiveChainId(chain.id);
      return chain;
    },
    [chains, setActiveChainId]
  );

  const deleteChain = useCallback(
    (id: string) => {
      const newChains = chains.filter((c) => c.id !== id);
      if (newChains.length === 0) {
        const fallback = createChain("New Decision Chain");
        setChains([fallback]);
        saveChains([fallback]);
        setActiveChainId(fallback.id);
      } else {
        setChains(newChains);
        saveChains(newChains);
        if (activeChainId === id) {
          setActiveChainId(newChains[0].id);
        }
      }
    },
    [chains, activeChainId, setActiveChainId]
  );

  const renameChain = useCallback(
    (id: string, name: string) => {
      const newChains = chains.map((c) =>
        c.id === id ? { ...c, name, updatedAt: new Date().toISOString() } : c
      );
      setChains(newChains);
      saveChains(newChains);
    },
    [chains]
  );

  return {
    chains,
    activeChain,
    activeChainId,
    loaded,
    setActiveChainId,
    saveChain,
    addChain,
    deleteChain,
    renameChain,
  };
}
