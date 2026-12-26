import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";

const SETTLE_MS = 180;
const EASE = `transform ${SETTLE_MS}ms cubic-bezier(0.2, 0, 0, 1)`;

/**
 * Drag rows of a short list into a new order. Put `list` on the rows' parent and `handle(key)` on a button in each row.
 * `onMove(key, to)` runs once the row has settled in its new place. Arrow keys move a row too.
 */
export function useRowDrag(onMove) {
  const list = useRef(null);
  const drag = useRef(null);
  const latest = useRef(onMove);
  latest.current = onMove;

  useEffect(() => () => clearTimeout(drag.current?.timer), []);

  function finish() {
    const d = drag.current;
    if (!d) return;
    clearTimeout(d.timer);
    drag.current = null;
    // Reorder and drop the offsets in one go, so no frame shows only one of them.
    if (d.to !== d.from) flushSync(() => latest.current(d.key, d.to));
    for (const row of d.rows) {
      row.style.transition = row.style.transform = "";
      delete row.dataset.dragging;
    }
  }

  function start(e, key) {
    if (e.button !== 0) return;
    // A row still settling from the last drag lands now.
    finish();
    const rows = [...list.current.children];
    const from = rows.findIndex((r) => r.contains(e.currentTarget));
    const spots = rows.map((r) => ({ top: r.offsetTop, bottom: r.offsetTop + r.offsetHeight }));
    e.currentTarget.setPointerCapture(e.pointerId);
    rows[from].dataset.dragging = "";
    const transition = matchMedia("(prefers-reduced-motion: reduce)").matches ? "" : EASE;
    rows.forEach((r, i) => i !== from && (r.style.transition = transition));
    drag.current = { key, rows, spots, from, to: from, startY: e.pageY, transition };
  }

  function track(e) {
    const d = drag.current;
    if (!d || d.timer) return;
    const { rows, spots, from } = d;
    const own = spots[from];
    const min = spots[0].top - own.top;
    const max = spots.at(-1).bottom - own.bottom;
    const raw = e.pageY - d.startY;
    // Past either end the row follows only a little.
    const y = raw < min ? min + (raw - min) * 0.2 : raw > max ? max + (raw - max) * 0.2 : raw;
    d.to = from;
    spots.forEach((s, i) => {
      const middle = (s.top + s.bottom) / 2;
      if (i > from && own.bottom + y > middle) d.to = i;
      if (i < from && own.top + y < middle) d.to = Math.min(d.to, i);
    });
    const height = own.bottom - own.top;
    rows.forEach((row, i) => {
      const shift = i === from ? y : i > from && i <= d.to ? -height : i < from && i >= d.to ? height : 0;
      row.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  }

  function release(cancelled) {
    const d = drag.current;
    if (!d || d.timer) return;
    const { rows, spots, from } = d;
    if (cancelled) {
      d.to = from;
      rows.forEach((row, i) => i !== from && (row.style.transform = ""));
    }
    const y = d.to > from ? spots[d.to].bottom - spots[from].bottom : spots[d.to].top - spots[from].top;
    rows[from].style.transition = d.transition;
    rows[from].style.transform = `translateY(${y}px)`;
    d.timer = setTimeout(finish, d.transition ? SETTLE_MS : 0);
  }

  function press(e, key) {
    if (e.key === "Escape") release(true);
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    if (drag.current) return;
    const button = e.currentTarget;
    const rows = [...list.current.children];
    const to = rows.findIndex((r) => r.contains(button)) + (e.key === "ArrowUp" ? -1 : 1);
    if (to < 0 || to >= rows.length) return;
    flushSync(() => latest.current(key, to));
    // Moving the row in the page can drop its focus.
    button.focus();
  }

  const handle = (key) => ({
    onPointerDown: (e) => start(e, key),
    onPointerMove: track,
    onPointerUp: () => release(false),
    onPointerCancel: () => release(true),
    onKeyDown: (e) => press(e, key),
  });
  return { list, handle };
}
