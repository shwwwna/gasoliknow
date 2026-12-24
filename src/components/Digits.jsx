/**
 * Seven-segment LCD number, like the counters on a fuel pump. The drawing is decorative: `label` is laid over it as
 * invisible text, for screen readers, selecting and copying. `live` announces the label when it changes.
 */
const W = 13;
const H = 22;
const T = 3.4; // segment thickness
const GAP = 0.22; // space where two segments meet
const HALF = T / 2;
const MID = H / 2;

// Outer edges run right into the corners, so each digit keeps a solid outline.
const flipX = (points) => points.map(([x, y]) => [W - x, y]);
const flipY = (points) => points.map(([x, y]) => [x, H - y]);
const top = [[GAP, 0], [W - GAP, 0], [W - T - GAP, T], [T + GAP, T]];
const upperLeft = [[0, GAP], [T, T + GAP], [T, MID - HALF - GAP], [HALF, MID - GAP], [0, MID - GAP]];
const middle = [[HALF + GAP, MID], [T + GAP, MID - HALF], [W - T - GAP, MID - HALF], [W - HALF - GAP, MID], [W - T - GAP, MID + HALF], [T + GAP, MID + HALF]];
const SEGMENTS = {
  a: top,
  b: flipX(upperLeft),
  c: flipX(flipY(upperLeft)),
  d: flipY(top),
  e: flipY(upperLeft),
  f: upperLeft,
  g: middle,
};
const LIT = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g" };
const DIGIT_WIDTH = W + 3;
const MARK_WIDTH = T + 2.2;
const FONT_DIGIT = 0.616; // width of a tabular digit in the page font, in em

export default function Digits({ text, label, live = false, className = "" }) {
  let x = 0;
  const glyphs = [...text].map((ch) => {
    const at = x;
    x += ch === "." || ch === "," ? MARK_WIDTH : DIGIT_WIDTH;
    return { ch, at };
  });

  // Size the text so its digits land on the drawn ones, including when a long number is shrunk to fit.
  const scale = DIGIT_WIDTH / FONT_DIGIT;
  const fontSize = `min(${(scale / H) * 100}cqh, ${(scale / (x - 3)) * 100}cqw)`;

  return (
    <div className={`relative [container-type:size] ${className}`}>
      {/* The box is exactly as tall as a digit, so digits centre properly. Comma tails hang below it. */}
      <svg viewBox={`0 0 ${x - 3} ${H}`} preserveAspectRatio="xMaxYMid meet" className="size-full overflow-visible" fill="currentColor" aria-hidden>
        {glyphs.map(({ ch, at }, i) => (
          <g key={i} transform={`translate(${at} 0)`}>
            {ch === "." && <rect y={H - T} width={T} height={T} />}
            {ch === "," && <path d={`M0 ${H - T}h${T}v${T}l-1.6 3H.3L1.3 ${H}H0z`} />}
            {[...(LIT[ch] ?? "")].map((name) => (
              <polygon key={name} points={SEGMENTS[name].join(" ")} />
            ))}
          </g>
        ))}
      </svg>
      <span className="absolute inset-y-0 right-0 flex items-center pt-[0.2em] leading-none whitespace-nowrap text-transparent tabular-nums selection:bg-sky-600/40 selection:text-transparent" style={{ fontSize }} aria-live={live ? "polite" : undefined}>
        {label}
      </span>
    </div>
  );
}
