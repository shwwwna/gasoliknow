import { useEffect, useState } from "react";
import { chooseTheme, currentTheme, followDevice } from "../lib/theme.js";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => followDevice(setTheme), []);
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => {
        chooseTheme(next);
        setTheme(next);
      }}
      className="flex items-center gap-2 rounded-lg px-3 font-semibold hover:bg-tint"
    >
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {next === "dark" ? (
          <path d="M16.5 12A7 7 0 0 1 8 3.5a7 7 0 1 0 8.5 8.5z" />
        ) : (
          <path d="M10 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10 1.8v1.5M10 16.7v1.5M1.8 10h1.5M16.7 10h1.5M4.2 4.2l1.1 1.1M14.7 14.7l1.1 1.1M4.2 15.8l1.1-1.1M14.7 5.3l1.1-1.1" />
        )}
      </svg>
      {next === "dark" ? "Dark mode" : "Light mode"}
    </button>
  );
}
