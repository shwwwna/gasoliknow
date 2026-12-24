import { useId } from "react";

/** Numeric text field with optional prefix/suffix, hint and error. */
export default function Field({ label, name, value, onChange, prefix, suffix, hint, error, placeholder, className = "" }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-panel px-3 focus-within:outline-3 focus-within:-outline-offset-1 ${
          error ? "border-danger focus-within:outline-danger" : "border-edge focus-within:outline-accent"
        }`}
      >
        {prefix && <span className="pt-[0.2em] pr-1.5 text-lg text-muted">{prefix}</span>}
        <input
          id={id}
          name={name}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(name, e.target.value)}
          onFocus={(e) => e.target.select()}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? hintId : undefined}
          className="w-full min-w-0 bg-transparent pt-[calc(0.5rem+0.1em)] pb-[calc(0.5rem-0.1em)] text-lg font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-muted"
        />
        {suffix && <span className="pt-[0.2em] pl-2 whitespace-nowrap text-muted">{suffix}</span>}
      </div>
      {(error || hint) && (
        <p id={hintId} className={`note mt-1.5 ${error ? "font-semibold text-danger!" : ""}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
