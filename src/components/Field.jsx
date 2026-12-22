import { useId } from "react";

/** Numeric text field with optional prefix/suffix, hint and error. */
export default function Field({ label, name, value, onChange, prefix, suffix, hint, error, placeholder, className = "" }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
        {label}
      </label>
      <div
        className={`flex items-stretch overflow-hidden rounded-lg border bg-white focus-within:ring-2 dark:bg-stone-900 ${
          error ? "border-red-500 focus-within:ring-red-500/30" : "border-stone-300 focus-within:border-amber-500 focus-within:ring-amber-500/30 dark:border-stone-700"
        }`}
      >
        {prefix && <span className="flex items-center bg-stone-100 px-3 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-400">{prefix}</span>}
        <input
          id={id}
          name={name}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(name, e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? hintId : undefined}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-base tabular-nums text-stone-900 outline-none placeholder:text-stone-500 dark:placeholder:text-stone-400 dark:text-stone-100"
        />
        {suffix && <span className="flex items-center whitespace-nowrap bg-stone-100 px-3 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-400">{suffix}</span>}
      </div>
      {(error || hint) && (
        <p id={hintId} className={`mt-1 text-xs ${error ? "text-red-600 dark:text-red-400" : "text-stone-500 dark:text-stone-400"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
