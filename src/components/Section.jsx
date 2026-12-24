/** Step number and title. Screen readers hear "Step 1: ...". */
export function StepTitle({ step, title, note }) {
  return (
    <span className="flex items-center gap-3.5">
      <span className="step">
        <span className="sr-only">Step </span>
        <span className="trim-both">{step}</span>
        <span className="sr-only">: </span>
      </span>
      <span>
        <span className="block text-xl leading-7 font-bold">{title}</span>
        {note && <span className="note block font-normal">{note}</span>}
      </span>
    </span>
  );
}

/** One numbered step of the trip form. */
export default function Section({ step, title, note, children }) {
  return (
    <section className="p-5 sm:p-6">
      <h2 className="mb-4">
        <StepTitle step={step} title={title} note={note} />
      </h2>
      {children}
    </section>
  );
}
