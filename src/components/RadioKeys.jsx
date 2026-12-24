import { useId } from "react";

/** Pick one of a few options: native radios that look like the pump's push buttons. `options` is [value, label] pairs. */
export default function RadioKeys({ label, options, value, onChange, keyClass = "" }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-3">
      {options.map(([key, text]) => (
        <label key={key} className={`key relative grid min-h-11 place-items-center ${keyClass}`}>
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          {text}
        </label>
      ))}
    </div>
  );
}
