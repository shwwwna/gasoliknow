import { useEffect, useRef, useState } from "react";

let lastKey = 0;
export const blank = () => ({ key: ++lastKey, text: "", place: null });

/** The place boxes of a trip in driving order: start, any stops, destination. */
export function useEntries() {
  const [entries, setEntries] = useState(() => [blank(), blank()]);
  const inputs = useRef(new Map());
  const focusNext = useRef(null);
  const focus = (key) => inputs.current.get(key)?.focus();

  // A new stop's box exists only after the render that adds it.
  useEffect(() => {
    if (focusNext.current === null) return;
    focus(focusNext.current);
    focusNext.current = null;
  }, [entries]);

  function addStop() {
    const stop = blank();
    focusNext.current = stop.key;
    setEntries((list) => [...list.slice(0, -1), stop, list.at(-1)]);
  }
  function removeStop(key) {
    setEntries((list) => list.filter((e) => e.key !== key));
    // The button just pressed is gone, so keep keyboard focus nearby.
    focus(entries.at(-1).key);
  }
  const inputRef = (key) => (el) => {
    if (el) inputs.current.set(key, el);
    else inputs.current.delete(key);
  };

  return { entries, setEntries, addStop, removeStop, inputRef, focus };
}