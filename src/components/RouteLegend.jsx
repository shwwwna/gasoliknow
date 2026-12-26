export default function RouteLegend() {
  return (
    <figcaption className="note mt-2 flex flex-wrap gap-x-5 gap-y-1">
      <span className="flex items-center gap-2"><span className="h-1 w-6 rounded-full bg-ink" />City and regular roads</span>
      <span className="flex items-center gap-2"><span className="h-2 w-6 rounded-full bg-action" />Expressway</span>
    </figcaption>
  );
}