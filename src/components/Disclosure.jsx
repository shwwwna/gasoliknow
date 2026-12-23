/** Plus sign that turns into a minus when the surrounding <details> opens. */
export function Toggle() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 8h12" />
      <path d="M8 2v12" className="group-open:hidden" />
    </svg>
  );
}

/** Collapsible sub-section. */
export default function Disclosure({ title, children }) {
  return (
    <details className="group border-t border-line">
      <summary className="flex list-none items-center justify-between gap-3 py-3 font-semibold hover:text-accent">
        {title}
        <Toggle />
      </summary>
      <div className="space-y-4 pt-1 pb-5">{children}</div>
    </details>
  );
}
