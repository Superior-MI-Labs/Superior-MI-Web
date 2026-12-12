"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchPublicNodes, type PublicSearchEntry } from "../discovery/public-search";
import { useActivateRoute } from "./use-activate-route";

interface PublicNodeSearchProps {
  readonly entries: readonly PublicSearchEntry[];
  readonly activeNodeId: string;
  readonly surface: "network" | "workspace";
}

export function PublicNodeSearch({ entries, activeNodeId, surface }: PublicNodeSearchProps) {
  const activateRoute = useActivateRoute();
  const inputId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchPublicNodes(entries, query), [entries, query]);
  const hasQuery = Boolean(query.trim());

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <div className={"public-search " + surface + "-search"}
      onKeyDown={event => {
        if (event.key === "Escape" && hasQuery) {
          event.preventDefault();
          setQuery("");
          searchInput.current?.focus();
        }
      }}>
      <label className="public-search__label" htmlFor={inputId}>
        {surface === "network" ? "Explore network" : "Search public resources"}
      </label>
      <div className="public-search__input-row">
        <input id={inputId} ref={searchInput} type="search" value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Search Superior MI" autoComplete="off" />
        <kbd>⌘/Ctrl K</kbd>
      </div>
      <p className="sr-only" role="status">
        {hasQuery ? results.total + " matching public nodes" +
          (results.total > results.entries.length ? "; showing " + results.entries.length : "") : ""}
      </p>
      {hasQuery ? (
        <div className="public-search__results" role="group" aria-label="Search results">
          {results.entries.length > 0 ? results.entries.map(node => (
            <button key={node.id} type="button"
              aria-current={node.id === activeNodeId ? "page" : undefined}
              onClick={() => {
                setQuery("");
                searchInput.current?.focus();
                activateRoute(node.route);
              }}>
              <span>{node.type}</span>
              <strong title={node.title}>{node.label}</strong>
              <small>{node.status}</small>
            </button>
          )) : <p>No matching public nodes.</p>}
          {results.total > results.entries.length ?
            <p>Showing {results.entries.length} of {results.total}. Refine your search for more specific results.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
