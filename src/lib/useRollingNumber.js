import { useEffect, useRef, useState } from "react";

const DURATION = 450;

/** Runs from the last value to the new one, the way a pump's counter climbs. Null passes straight through. */
export function useRollingNumber(target) {
  const [shown, setShown] = useState(target);
  const latest = useRef(target);

  useEffect(() => {
    const from = latest.current;
    const jump = target === null || from === null || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (jump || from === target) {
      latest.current = target;
      setShown(target);
      return;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION));
      latest.current = t === 1 ? target : from + (target - from) * (1 - (1 - t) ** 3);
      setShown(latest.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown;
}
