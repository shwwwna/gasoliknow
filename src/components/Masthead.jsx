// Live, each page has its own domain. Locally they are / and /ev.
const LIVE = window.location.hostname.endsWith(".bysnstudio.com");
const GAS_URL = LIVE ? "https://gas.bysnstudio.com/" : "/";
const EV_URL = LIVE ? "https://ev.bysnstudio.com/" : "/ev";

const PAGES = [
  ["gas", GAS_URL, "Gas"],
  ["ev", EV_URL, "Electric"],
];

export default function Masthead({ page, title, note }) {
  return (
    <header className="masthead">
      <div className="mx-auto max-w-5xl px-4 pt-5 pb-28 sm:pt-7 sm:pb-32">
        <div className="flex items-center justify-between gap-4">
          <p className="flex items-center gap-2.5 text-lg font-bold">
            <img src={page === "ev" ? "/favicon-ev.svg" : "/favicon.svg"} alt="" width="32" height="32" />
            <span>
              Gasoli<span className="text-accent">Know</span>
            </span>
          </p>
          <nav aria-label="Calculators" className="-my-1.5 flex gap-1">
            {PAGES.map(([key, href, label]) => (
              <a
                key={key}
                href={href}
                aria-current={key === page ? "page" : undefined}
                className="inline-flex min-h-11 items-center px-2.5 font-semibold text-muted underline-offset-6 hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:decoration-3"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
        <h1 className="mt-7 max-w-3xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:mt-10 sm:text-6xl">{title}</h1>
        <p className="mt-4 text-lg text-muted">{note}</p>
      </div>
    </header>
  );
}
