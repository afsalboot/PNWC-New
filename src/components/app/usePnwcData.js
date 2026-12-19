"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./constants";

const endpoints = {
  stats: "/api/dashboard",
  borrowers: "/api/borrowers",
  equipment: "/api/equipment",
  transactions: "/api/transactions",
  users: "/api/users",
};
const emptyValues = { stats: {}, borrowers: [], equipment: [], transactions: [], users: [] };

// Shared by every page for the life of the app (each page mounts its own
// hook). A page shows what's cached straight away and refreshes it in the
// background, so moving between pages doesn't flash a loading state.
const cache = new Map(); // resource -> data
const inFlight = new Map(); // resource -> promise, so parallel loads share one request
let generation = 0; // bumped by clearPnwcData so older requests don't refill the cache

/** Forget every cached list (another account signed in, or signed out). */
export function clearPnwcData() {
  generation += 1;
  cache.clear();
  inFlight.clear();
}

function fetchResource(resource, fresh) {
  // After a change (fresh), don't reuse a request that started before it.
  if (fresh || !inFlight.has(resource)) {
    const startedIn = generation;
    const request = api(endpoints[resource]).then((data) => {
      if (startedIn === generation) cache.set(resource, data);
      return data;
    });
    inFlight.set(resource, request);
    request.finally(() => {
      if (inFlight.get(resource) === request) inFlight.delete(resource);
    }).catch(() => {});
  }
  return inFlight.get(resource);
}

function readCache(resources) {
  return Object.fromEntries(resources.map((resource) => [resource, cache.has(resource) ? cache.get(resource) : emptyValues[resource]]));
}

/**
 * Loads the data a page needs, e.g. usePnwcData(["equipment", "transactions"]).
 * Resources: stats, borrowers, equipment, transactions, users. Call
 * loadData() after a change to fetch them again.
 */
export function usePnwcData(resources = ["stats", "borrowers", "equipment", "transactions"]) {
  const key = resources.join(",");
  const resourcesRef = useRef(resources);
  const [data, setData] = useState(() => readCache(resources));
  const [loading, setLoading] = useState(() => !resources.every((resource) => cache.has(resource)));
  const [message, setMessage] = useState("");

  const load = useCallback(async function load(fresh) {
    const needed = resourcesRef.current;
    if (!needed.every((resource) => cache.has(resource))) setLoading(true);
    try {
      const rows = await Promise.all(needed.map((resource) => fetchResource(resource, fresh)));
      setData(Object.fromEntries(needed.map((resource, index) => [resource, rows[index]])));
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadData = useCallback(() => load(true), [load]);

  useEffect(() => {
    resourcesRef.current = key.split(",");
    const timer = window.setTimeout(() => load(false), 0);
    // Refresh after the connection comes back (data may be stale or missing).
    window.addEventListener("online", loadData);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", loadData);
    };
  }, [key, load, loadData]);

  return {
    loading,
    message,
    setMessage,
    stats: data.stats ?? emptyValues.stats,
    borrowers: data.borrowers ?? emptyValues.borrowers,
    equipment: data.equipment ?? emptyValues.equipment,
    transactions: data.transactions ?? emptyValues.transactions,
    users: data.users ?? emptyValues.users,
    loadData,
  };
}
