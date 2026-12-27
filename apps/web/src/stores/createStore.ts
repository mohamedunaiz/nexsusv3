/**
 * Minimal external store, dependency-free (the project doesn't have
 * zustand/redux installed and this integration deliberately avoids
 * adding a new state-management dependency for what's a handful of
 * simple stores). Built on React's official `useSyncExternalStore`.
 */
import { useSyncExternalStore } from 'react';

export function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  const getState = () => state;

  const setState = (updater: T | ((prev: T) => T)) => {
    state = typeof updater === 'function' ? (updater as (prev: T) => T)(state) : updater;
    listeners.forEach((l) => l());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const useStoreState = () => useSyncExternalStore(subscribe, getState);

  return { getState, setState, subscribe, useStoreState };
}
