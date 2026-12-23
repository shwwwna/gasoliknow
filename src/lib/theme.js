const KEY = "gasoliknow:theme";
const DARK = "(prefers-color-scheme: dark)";

/** The theme on screen now. index.html and ev.html set it before first paint, so the page never flashes the wrong one. */
export const currentTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function show(theme) {
  document.documentElement.dataset.theme = theme;
}

/** Show a theme and remember it on this device. */
export function chooseTheme(theme) {
  show(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage disabled: the choice lasts until reload */
  }
}

/** Until the user chooses, keep following the device setting. Returns a cleanup function. */
export function followDevice(onChange) {
  const media = matchMedia(DARK);
  const update = () => {
    let chosen = null;
    try {
      chosen = localStorage.getItem(KEY);
    } catch {
      /* storage disabled */
    }
    if (!chosen) show(media.matches ? "dark" : "light");
    onChange(currentTheme());
  };
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
