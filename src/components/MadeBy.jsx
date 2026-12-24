/** Links to the studio. No "noreferrer", so the studio's analytics can tell which app a visitor came from. */
export default function MadeBy() {
  return (
    <p className="note mt-2">
      Made by SN Studio.{" "}
      <a className="link font-semibold" href="https://bysnstudio.com/" target="_blank" rel="noopener">
        Need a website?
      </a>
    </p>
  );
}
