/** Collapsible sub-section inside a card. */
export default function Disclosure({ title, children }) {
  return (
    <details className="group mt-3 border-t border-stone-200 pt-3 dark:border-stone-800">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium">
        {title}
        <span className="text-lg text-stone-500 transition-transform group-open:rotate-45 motion-reduce:transition-none dark:text-stone-400" aria-hidden>
          +
        </span>
      </summary>
      <div className="mt-3 space-y-3">{children}</div>
    </details>
  );
}
