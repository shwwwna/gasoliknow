import { useState } from "react";

/** Saved cars: name + city and highway fuel economy. */
export default function CarProfiles({ cars, input, onSelect, onSave, onDelete }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const active = cars.find((c) => c.economy === input.economy && c.economyHighway === input.economyHighway);

  function submit(e) {
    e.preventDefault();
    const n = name.trim().slice(0, 40);
    if (!n) return;
    onSave({ name: n, economy: input.economy, economyHighway: input.economyHighway });
    setName("");
    setSaving(false);
  }

  return (
    <div className="space-y-2">
      {cars.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Saved cars">
          {cars.map((car) => (
            <li key={car.name} className="flex">
              <button
                type="button"
                onClick={() => onSelect(car)}
                aria-pressed={active?.name === car.name}
                className={`rounded-l-full border py-1 pl-3 pr-2 text-sm ${
                  active?.name === car.name
                    ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200"
                    : "border-stone-300 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                }`}
              >
                {car.name} <span className="text-stone-600 dark:text-stone-400">· {car.economy} km/L</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(car.name)}
                aria-label={`Delete ${car.name}`}
                className="rounded-r-full border border-l-0 min-w-11 border-stone-300 px-2 text-sm text-stone-500 hover:text-red-600 dark:text-stone-400 dark:border-stone-700"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {saving ? (
        <form onSubmit={submit} className="flex gap-2">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Car name, e.g. Vios"
            aria-label="Car name"
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-600 dark:border-stone-700 dark:focus:ring-amber-400 dark:bg-stone-900"
          />
          <button type="submit" className="rounded-lg bg-amber-500 px-3 text-sm font-medium text-stone-950 hover:bg-amber-400">Save</button>
          <button type="button" onClick={() => setSaving(false)} className="px-2 text-sm text-stone-500">Cancel</button>
        </form>
      ) : (
        <button type="button" onClick={() => setSaving(true)} className="text-sm text-amber-700 underline-offset-2 hover:underline dark:text-amber-400">
          + Save this car's fuel economy
        </button>
      )}
    </div>
  );
}
