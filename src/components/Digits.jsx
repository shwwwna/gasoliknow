/** Seven-segment LCD number, like the counters on a fuel pump. Decorative: callers supply the text for screen readers. */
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

export default function Digits({ text, className = "" }) {
  let x = 0;
  const glyphs = [...text].map((ch) => {
    const at = x;
    x += ch === "." || ch === "," ? MARK_WIDTH : DIGIT_WIDTH;
    return { ch, at };
  });

  return (
    <svg viewBox={`0 0 ${x - 3} ${H + 3}`} preserveAspectRatio="xMaxYMid meet" className={className} fill="currentColor" aria-hidden>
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
  );
}
