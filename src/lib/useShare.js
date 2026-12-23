import { useState } from "react";

const IDLE = "Share this trip";

/** Share or copy a link to this page with the given query string. Returns [button label, share function]. */
export function useShare() {
  const [label, setLabel] = useState(IDLE);

  async function share(query) {
    const url = `${window.location.origin}${window.location.pathname}?${query}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "GasoliKnow trip cost", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setLabel("Link copied");
    } catch (e) {
      if (e.name === "AbortError") return;
      window.prompt("Copy this link:", url);
    }
    setTimeout(() => setLabel(IDLE), 2000);
  }

  return [label, share];
}
