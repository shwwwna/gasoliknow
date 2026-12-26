import { useEffect, useId, useRef, useState } from "react";
import { distinct, geocode } from "../lib/route.js";

const MIN_CHARS = 3;
const PAUSE_MS = 300;

/**
 * Place search box with suggestions (an ARIA combobox). `value` is { text, place }: place is the suggestion
 * picked, or null while the text is only typed. `stacked` puts the label beside a borderless box, for rows that share one frame.
 */
export default function PlaceField({ label, value, onChange, inputRef, search: lookUp = geocode, stacked = false, ...input }) {
  const id = useId();
  const [places, setPlaces] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const search = useRef({});
  const shown = open && places.length > 0;

  function stop() {
    clearTimeout(search.current.timer);
    search.current.ctrl?.abort();
  }
  useEffect(() => stop, []);

  function type(text) {
    stop();
    onChange({ text, place: null });
    setActive(-1);
    const query = text.trim();
    if (query.length < MIN_CHARS) {
      setPlaces([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const found = distinct(await lookUp(query, ctrl.signal));
        if (ctrl.signal.aborted) return;
        setPlaces(found);
        setActive(-1);
        setOpen(true);
      } catch {
        // Suggestions are a help, not a requirement: "Find distance" searches again and explains any failure.
        if (!ctrl.signal.aborted) setPlaces([]);
      }
    }, PAUSE_MS);
    search.current = { ctrl, timer };
  }

  function close() {
    stop();
    setOpen(false);
    setActive(-1);
  }

  function pick(place) {
    close();
    setPlaces([]);
    onChange({ text: place.label, place });
  }

  function onKeyDown(e) {
    if (e.nativeEvent.isComposing) return;
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && places.length) {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? places.length - 1 : (i + step + places.length) % places.length));
    } else if (e.key === "Enter") {
      if (shown && active >= 0) {
        e.preventDefault();
        pick(places[active]);
      } else close();
    } else if (e.key === "Escape" && shown) {
      e.preventDefault();
      close();
    }
  }

  return (
    <div className={`relative min-w-0 flex-1 ${stacked ? "flex items-center gap-2" : ""}`}>
      <label htmlFor={id} className={stacked ? "w-14 shrink-0 font-semibold" : "label"}>{label}</label>
      <input
        {...input}
        ref={inputRef}
        id={id}
        className={`control ${stacked ? "border-transparent! bg-transparent! px-2!" : ""}`}
        value={value.text}
        onChange={(e) => type(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={close}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
      />
      <ul id={`${id}-list`} role="listbox" aria-label={`${label}: suggestions`} hidden={!shown} className="suggestions">
        {places.map((p, i) => (
          <li
            key={p.label}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            // Keeps focus in the box, so its blur doesn't close the list before the click lands.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(p)}
          >
            <span className="font-semibold">{p.label.split(", ")[0]}</span>
            <span className="text-sm text-muted">{p.label.split(", ").slice(1).join(", ")}</span>
          </li>
        ))}
      </ul>
      <span role="status" className="sr-only">
        {shown ? `${places.length} ${places.length === 1 ? "suggestion" : "suggestions"}` : ""}
      </span>
    </div>
  );
}
