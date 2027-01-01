"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { pharmacy as defaultStore, type PharmacyConfig } from "@/data/store";
import { inventory as defaultInventory, type InventoryRow } from "@/data/stock";
import {
  fetchPublicCatalogue,
  mapPublicItemsToRows,
  mapPublicStoreToConfig,
  PUBLIC_API_BASE,
  readCachedCatalogue,
  writeCachedCatalogue,
} from "@/lib/publicApi";

export type CatalogueSource =
  | "loading"
  | "local_demo"
  | "live"
  | "stale"
  | "unavailable";

interface PublicCatalogueContextValue {
  store: PharmacyConfig;
  items: readonly InventoryRow[];
  exactQuantityShown: boolean;
  source: CatalogueSource;
  lastUpdatedIso: string | null;
  staleError: string | null;
  refresh: () => void;
}

const PublicCatalogueContext = createContext<PublicCatalogueContextValue | null>(null);
const POLL_INTERVAL_MS = 30_000;

export function PublicCatalogueProvider({ children }: { children: React.ReactNode }) {
  const isProdWithoutApi =
    !PUBLIC_API_BASE && process.env.NODE_ENV === "production" && !defaultStore.demo;

  const [store, setStore] = useState<PharmacyConfig>(defaultStore);
  const [items, setItems] = useState<readonly InventoryRow[]>(
    PUBLIC_API_BASE || isProdWithoutApi ? [] : defaultInventory,
  );
  const [exactQuantityShown, setExactQuantityShown] = useState(!PUBLIC_API_BASE);
  const [source, setSource] = useState<CatalogueSource>(
    PUBLIC_API_BASE ? "loading" : isProdWithoutApi ? "unavailable" : "local_demo",
  );
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string | null>(null);
  const [staleError, setStaleError] = useState<string | null>(null);

  const loadCatalogue = useCallback(async () => {
    if (!PUBLIC_API_BASE) {
      return;
    }
    try {
      const payload = await fetchPublicCatalogue();
      writeCachedCatalogue(payload);
      setStore(mapPublicStoreToConfig(payload));
      setItems(mapPublicItemsToRows(payload.items || []));
      setExactQuantityShown(Boolean(payload.store?.exactPublicQuantity));
      setLastUpdatedIso(payload.stockUpdatedAt || new Date().toISOString());
      setSource("live");
      setStaleError(null);
    } catch (err) {
      const cached = readCachedCatalogue();
      if (cached?.payload) {
        setStore(mapPublicStoreToConfig(cached.payload));
        setItems(mapPublicItemsToRows(cached.payload.items || []));
        setExactQuantityShown(Boolean(cached.payload.store?.exactPublicQuantity));
        setLastUpdatedIso(
          cached.payload.stockUpdatedAt || new Date(cached.fetchedAt).toISOString(),
        );
        setSource("stale");
        setStaleError(err instanceof Error ? err.message : "Network error");
      } else {
        // Never substitute demo stock when live API is unavailable.
        setItems([]);
        setSource("unavailable");
        setStaleError(err instanceof Error ? err.message : "Store API unreachable");
      }
    }
  }, []);

  useEffect(() => {
    if (!PUBLIC_API_BASE) return;
    loadCatalogue();

    const onFocus = () => loadCatalogue();
    const onVisibility = () => {
      if (!document.hidden) loadCatalogue();
    };
    const intervalId = window.setInterval(() => {
      if (!document.hidden) loadCatalogue();
    }, POLL_INTERVAL_MS);

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(intervalId);
    };
  }, [loadCatalogue]);

  const value = useMemo<PublicCatalogueContextValue>(
    () => ({
      store,
      items,
      exactQuantityShown,
      source,
      lastUpdatedIso,
      staleError,
      refresh: loadCatalogue,
    }),
    [exactQuantityShown, items, lastUpdatedIso, loadCatalogue, source, staleError, store],
  );

  return (
    <PublicCatalogueContext.Provider value={value}>
      {children}
    </PublicCatalogueContext.Provider>
  );
}

export function usePublicCatalogue(): PublicCatalogueContextValue {
  const ctx = useContext(PublicCatalogueContext);
  if (!ctx) {
    return {
      store: defaultStore,
      items: defaultInventory,
      exactQuantityShown: true,
      source: "local_demo",
      lastUpdatedIso: null,
      staleError: null,
      refresh: () => {},
    };
  }
  return ctx;
}
