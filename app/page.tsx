"use client";

import { useEffect, useRef, useState } from "react";
import { sharedInput } from "@/lib/share";

type Service = "spotify" | "apple" | "youtube";
type Result = {
  kind: "song" | "album";
  title: string;
  artist: string;
  from: Service;
  links: Record<Service, { url: string; exact: boolean; otherEdition?: boolean }>;
};
type Problem = { title: string; message: string };

const NAMES: Record<Service, string> = {
  spotify: "Spotify",
  apple: "Apple Music",
  youtube: "YouTube Music",
};

// Full class names, so that Tailwind finds them in this file.
const BRAND: Record<Service, { solid: string; dashed: string; badge: string }> = {
  spotify: {
    solid: "bg-spotify text-on-spotify focus-visible:ring-spotify",
    dashed: "border-spotify focus-visible:ring-spotify",
    badge: "bg-spotify text-on-spotify",
  },
  apple: {
    solid: "bg-apple-music text-on-apple-music focus-visible:ring-apple-music",
    dashed: "border-apple-music focus-visible:ring-apple-music",
    badge: "bg-apple-music text-on-apple-music",
  },
  youtube: {
    solid: "bg-youtube-music text-on-youtube-music focus-visible:ring-youtube-music",
    dashed: "border-youtube-music focus-visible:ring-youtube-music",
    badge: "bg-youtube-music text-on-youtube-music",
  },
};

const PLATFORMS = [
  { name: "Spotify", dot: "bg-spotify" },
  { name: "Apple Music", dot: "bg-apple-music" },
  { name: "YouTube", dot: "bg-youtube-music" },
];

const panel =
  "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant";
const muted = "text-light-on-surface-variant dark:text-dark-on-surface-variant";
const bar =
  "w-full border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-lowest/90";
const container = "w-full max-w-md lg:max-w-5xl mx-auto px-page-margin lg:px-gutter-xl";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
}

export default function Home() {
  const [link, setLink] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLElement>(null);
  // Number of the newest search. An answer from an older search is ignored.
  const latest = useRef(0);

  // The Share menu of a music app opens this page with the shared item in the address.
  useEffect(() => {
    const shared = sharedInput(new URLSearchParams(location.search));
    if (!shared) return;
    // Remove the shared item, so that a reload does not search again.
    history.replaceState(null, "", location.pathname);
    setLink(shared);
    convert(shared);
  }, []);

  // On a small phone the result buttons can be below the screen.
  useEffect(() => {
    if (result) card.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  async function convert(value: string) {
    if (!value.trim()) return;
    // On a touch screen, close the keyboard so that it does not cover the result.
    if (matchMedia("(pointer: coarse)").matches) input.current?.blur();
    const search = ++latest.current;
    setLoading(true);
    setProblem(null);
    setResult(null);
    try {
      const res = await fetch(`/api/convert?url=${encodeURIComponent(value)}`);
      const data = await res.json();
      if (search !== latest.current) return;
      if (res.ok) setResult(data);
      else
        setProblem({
          title: res.status === 400 ? "Link not supported" : "Something went wrong",
          message: data.error,
        });
    } catch {
      if (search !== latest.current) return;
      setProblem({
        title: "No connection",
        message: "Could not connect. Check your internet connection and try again.",
      });
    } finally {
      if (search === latest.current) setLoading(false);
    }
  }

  function clear() {
    latest.current++;
    setLoading(false);
    setLink("");
    setResult(null);
    setProblem(null);
    input.current?.focus();
  }

  const formBorder = problem
    ? "border-light-error dark:border-dark-error ring-1 ring-light-error dark:ring-dark-error"
    : loading
      ? "border-light-primary dark:border-dark-primary ring-1 ring-light-primary dark:ring-dark-primary"
      : "border-light-outline-variant dark:border-dark-outline-variant";

  return (
    <div className="min-h-dvh w-full flex flex-col">
      <header className={`${bar} border-b`}>
        <div className={`${container} py-3.5 lg:py-4 flex items-center justify-between gap-gutter-md`}>
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              {/* The same mark as app/icon.svg. */}
              <svg
                viewBox="0 0 32 32"
                className="w-6 h-6 lg:w-7 lg:h-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3.5 23Q8 -5 12.5 23Q16 5 19.5 23Q22 14 24.5 23" />
                <circle cx="28.2" cy="21.6" r="2.4" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-title-lg leading-none">Song Hop</span>
              <span className={`font-mono text-mono-sm ${muted}`}>
                <span className="lg:hidden">NO LOGIN · INSTANT</span>
                <span className="hidden lg:inline">CROSS-PLATFORM LINK RESOLVER</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span
              className={`hidden lg:inline-flex items-center px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm ${muted}`}
            >
              NO LOGIN · ZERO HISTORY
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch between light and dark mode"
              className="inline-flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-100 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span className="icon text-[20px] dark:hidden" aria-hidden="true">dark_mode</span>
              <span className="icon text-[20px] hidden dark:inline-block" aria-hidden="true">light_mode</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`${container} py-gutter-lg lg:py-gutter-xl flex-1 flex flex-col gap-gutter-lg lg:grid lg:grid-cols-12 lg:gap-x-gutter-xl lg:content-center`}
      >
        <section
          aria-label="Paste a song or album link"
          className="flex flex-col gap-gutter-md lg:gap-gutter-lg lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-end"
        >
          <div className="flex flex-col gap-gutter-xs lg:gap-gutter-sm">
            <span className={`hidden lg:block font-mono text-mono-sm uppercase tracking-wider ${muted}`}>
              INSTANT MUSIC BRIDGE
            </span>
            <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-balance">
              One song link. Every player.
            </h1>
            <p className={`font-body text-body-md text-pretty ${muted}`}>
              Paste a song or album from Spotify, Apple Music, or YouTube Music to open it on the other two.
            </p>
          </div>

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              convert(link);
            }}
            className={`p-1.5 rounded-xl shadow-md flex items-center gap-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border ${formBorder}`}
          >
            <label className="flex-1 min-w-0">
              <span className="sr-only">Song or album link</span>
              <span className="relative flex items-center w-full">
                <span
                  className={`icon text-[18px] absolute left-3 pointer-events-none ${problem ? "text-light-error dark:text-dark-error" : muted}`}
                  aria-hidden="true"
                >
                  {problem ? "link_off" : "link"}
                </span>
                <input
                  ref={input}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  aria-invalid={problem ? true : undefined}
                  aria-describedby={problem ? "problem" : undefined}
                  placeholder="Paste song or album link..."
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData("text");
                    e.preventDefault();
                    setLink(pasted);
                    convert(pasted);
                  }}
                  className={`w-full pl-9 pr-8 py-2.5 rounded-lg bg-transparent border-0 placeholder:text-light-outline dark:placeholder:text-dark-outline font-mono text-base lg:text-mono-sm focus:ring-2 focus:outline-none ${problem ? "focus:ring-light-error dark:focus:ring-dark-error" : "focus:ring-light-primary dark:focus:ring-dark-primary"}`}
                />
                {link && (
                  <button
                    type="button"
                    onClick={clear}
                    aria-label="Clear link"
                    className={`absolute right-1.5 w-6 h-6 after:absolute after:-inset-2.5 rounded-full flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-100 ${muted}`}
                  >
                    <span className="icon text-[16px]" aria-hidden="true">close</span>
                  </button>
                )}
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 lg:py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-transform duration-100 ease-out active:scale-[0.97] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary disabled:cursor-wait"
            >
              {loading && (
                <span className="icon text-[18px] animate-spin-smooth" aria-hidden="true">progress_activity</span>
              )}
              {loading ? "Finding..." : "Find"}
            </button>
          </form>
        </section>

        <section
          aria-live="polite"
          aria-busy={loading}
          className="lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:self-center"
        >
          {!problem && !loading && !result && (
            <div
              className={`hidden lg:flex flex-col items-center justify-center gap-gutter-sm min-h-[280px] rounded-xl border-2 border-dashed border-light-outline-variant dark:border-dark-outline-variant ${muted}`}
            >
              <span className="icon text-[32px]" aria-hidden="true">album</span>
              <span className="font-body text-body-sm">Paste a link. The result shows here.</span>
            </div>
          )}

          {problem && (
            <div
              id="problem"
              role="alert"
              className="w-full p-gutter-md rounded-xl bg-light-error-container dark:bg-dark-error-container border border-light-error/30 dark:border-dark-error/30 text-light-on-error-container dark:text-dark-on-error-container flex items-start gap-gutter-sm shadow-sm"
            >
              <span className="icon text-[20px] shrink-0 mt-0.5" aria-hidden="true">error</span>
              <div className="flex flex-col gap-gutter-xs flex-1">
                <span className="font-title text-title-md">{problem.title}</span>
                <span className="font-body text-body-sm text-pretty">{problem.message}</span>
              </div>
            </div>
          )}

          {loading && (
            <article
              className={`w-full p-gutter-md lg:p-gutter-lg rounded-xl shadow-md flex flex-col gap-gutter-md lg:gap-gutter-lg ${panel}`}
            >
              <header className="flex items-center gap-gutter-md pb-gutter-md border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-lg bg-light-surface-container dark:bg-dark-surface-container animate-pulse shrink-0" />
                <div className="flex flex-col gap-gutter-xs flex-1">
                  <span className={`font-mono text-mono-sm uppercase tracking-wider ${muted}`}>FINDING MATCHES...</span>
                  <div className="h-6 w-3/4 rounded-sm bg-light-surface-container dark:bg-dark-surface-container animate-pulse" />
                  <div className="h-4 w-1/2 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse" />
                </div>
              </header>
              <footer className="flex flex-col gap-gutter-sm">
                <div className="h-16 w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse" />
                <div className="h-16 w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse" />
              </footer>
            </article>
          )}

          {result && (
            <article
              ref={card}
              className={`w-full p-gutter-md lg:p-gutter-lg rounded-xl shadow-md flex flex-col gap-gutter-md lg:gap-gutter-lg ${panel}`}
            >
              <header className="flex items-center gap-gutter-md pb-gutter-md border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center shrink-0">
                  <span className="icon text-[28px] lg:text-[32px]" aria-hidden="true">album</span>
                </div>
                <div className="flex flex-col gap-gutter-xs min-w-0 flex-1">
                  <span className={`font-mono text-mono-sm uppercase tracking-wider ${muted}`}>
                    {NAMES[result.from]} {result.kind === "album" ? "album" : "link"}
                  </span>
                  <h2 className="font-headline text-headline-md text-balance">{result.title}</h2>
                  <p className={`font-body text-title-md ${muted}`}>{result.artist}</p>
                </div>
              </header>

              <footer className="flex flex-col gap-gutter-sm">
                {(Object.keys(NAMES) as Service[])
                  .filter((service) => service !== result.from)
                  .map((service) => {
                    const { url, exact, otherEdition } = result.links[service];
                    const brand = BRAND[service];
                    return exact ? (
                      <a
                        key={service}
                        href={url}
                        className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-3.5 lg:py-4 rounded-lg font-label transition-transform duration-100 ease-out active:scale-[0.99] hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${brand.solid}`}
                      >
                        <span className="flex items-center gap-gutter-sm">
                          <span className="icon text-[22px] shrink-0" aria-hidden="true">play_arrow</span>
                          <span className="flex flex-col items-start">
                            <span className="text-label-lg">Open in {NAMES[service]}</span>
                            <span className="text-label-sm">{otherEdition ? "Other edition" : "Exact match"}</span>
                          </span>
                        </span>
                        <span className="icon text-[20px] shrink-0" aria-hidden="true">north_east</span>
                      </a>
                    ) : (
                      <a
                        key={service}
                        href={url}
                        className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-3.5 lg:py-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-dashed font-label transition-colors duration-100 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 ${brand.dashed}`}
                      >
                        <span className="flex items-center gap-gutter-sm">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${brand.badge}`}
                          >
                            <span className="icon text-[16px]" aria-hidden="true">search</span>
                          </span>
                          <span className="flex flex-col items-start">
                            <span className="text-label-lg">Search in {NAMES[service]}</span>
                            <span className={`text-label-sm ${muted}`}>No exact match. Opens a search.</span>
                          </span>
                        </span>
                        <span className={`icon text-[20px] shrink-0 ${muted}`} aria-hidden="true">arrow_forward</span>
                      </a>
                    );
                  })}
              </footer>
            </article>
          )}
        </section>

        <section
          aria-label="Supported services"
          className="grid grid-cols-3 gap-gutter-xs lg:gap-gutter-sm mt-auto lg:mt-0 lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:self-start"
        >
          {PLATFORMS.map((p) => (
            <div
              key={p.name}
              className={`p-3 rounded-lg flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-gutter-sm ${panel}`}
            >
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${p.dot}`} />
              <span className="font-label text-label-sm">{p.name}</span>
            </div>
          ))}
        </section>
      </main>

      <footer className={`${bar} border-t`}>
        <div className={`${container} py-3 lg:py-4 flex items-center justify-between gap-gutter-md font-mono text-mono-sm ${muted}`}>
          <span>
            AUTO-SEARCH ON PASTE<span className="hidden lg:inline"> · DIRECT APP LINKS</span>
          </span>
          <span>
            <span className="hidden lg:inline">NO ACCOUNT · </span>ZERO HISTORY
          </span>
        </div>
      </footer>
    </div>
  );
}
