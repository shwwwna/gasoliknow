import { useState } from "react";
import { FUEL } from "../lib/energy.js";

/** Saved vehicles: a name plus the input fields in `keys`, city and highway fuel economy by default. */
export default function CarProfiles({ cars, input, onSelect, onSave, onDelete, keys = ["economy", "economyHighway"], noun = "car", example = "Vios", energy = FUEL }) {
  const title = `${noun[0].toUpperCase()}${noun.slice(1)} name`;
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const active = cars.find((c) => keys.every((k) => c[k] === input[k]));

  function submit(e) {
    e.preventDefault();
    const n = name.trim().slice(0, 40);
    if (!n) return;
    onSave({ name: n, ...Object.fromEntries(keys.map((k) => [k, input[k]])) });
    setName("");
    setSaving(false);
  }

  return (
    <div className="space-y-3">
      {cars.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={`Saved ${noun}s`}>
          {cars.map((car) => {
            const on = active?.name === car.name;
            return (
              <li key={car.name} className={`flex max-w-full rounded-lg ${on ? "bg-action text-on-action" : "border border-edge"}`}>
                <button type="button" onClick={() => onSelect(car)} aria-pressed={on} className="min-w-0 truncate py-1 pr-1 pl-3">
                  <span className="font-semibold">{car.name}</span> {car.economy} {energy.economy}
                </button>
                <button type="button" onClick={() => onDelete(car.name)} aria-label={`Delete ${car.name}`} className="grid min-w-11 place-items-center">
                  <svg viewBox="0 0 16 16" className="size-3" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M2 2l12 12M14 2L2 14" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {saving ? (
        <form
          onSubmit={submit}
          onKeyDown={(e) => e.key === "Escape" && setSaving(false)}
          className="flex flex-wrap gap-2"
        >
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={`${title}, e.g. ${example}`} aria-label={title} className="control min-w-40 flex-1" />
          <button type="submit" className="btn">Save</button>
          <button type="button" onClick={() => setSaving(false)} className="key px-4">Cancel</button>
        </form>
      ) : (
        !active && (
          <button type="button" onClick={() => setSaving(true)} className="font-semibold text-accent underline underline-offset-3">
            {`Save this ${noun} for next time`}
          </button>
        )
      )}
    </div>
  );
}
