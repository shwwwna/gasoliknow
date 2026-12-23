import { useEffect, useState } from "react";
import { formatPeso } from "../lib/format.js";

/** Phones: keep the answer in view while editing the form above it. Hidden while the result itself is on screen. */
export default function CostBar({ trip, way }) {
  const [resultVisible, setResultVisible] = useState(false);

  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => setResultVisible(entry.isIntersecting), { rootMargin: "0px 0px -160px" });
    seen.observe(document.getElementById("results"));
    return () => seen.disconnect();
  }, []);

  if (resultVisible) return null;
  return (
    <a
      href="#results"
      className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 pump px-4 pt-3 focus-visible:-outline-offset-4 lg:hidden"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <span>
        <span className="block text-sm font-semibold">{way === "round" ? "Round trip" : "One way"}</span>
        <span className="block text-2xl leading-tight font-bold tabular-nums">{trip ? formatPeso(trip.total) : "Check inputs"}</span>
      </span>
      <span className="font-semibold underline underline-offset-3">See details</span>
    </a>
  );
}
