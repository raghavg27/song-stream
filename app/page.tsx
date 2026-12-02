"use client";

import { useState } from "react";

type Service = "spotify" | "apple" | "youtube";
type Result = {
  title: string;
  artist: string;
  from: Service;
  links: Record<Service, { url: string; exact: boolean }>;
};

const NAMES: Record<Service, string> = {
  spotify: "Spotify",
  apple: "Apple Music",
  youtube: "YouTube Music",
};

export default function Home() {
  const [link, setLink] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function convert(value: string) {
    if (!value.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/convert?url=${encodeURIComponent(value)}`);
      const data = await res.json();
      if (res.ok) setResult(data);
      else setError(data.error);
    } catch {
      setError("Could not connect. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Song Stream</h1>
      <p className="hint">Paste a song link from Spotify, Apple Music or YouTube Music.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          convert(link);
        }}
      >
        <input
          type="url"
          autoFocus
          placeholder="https://..."
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            e.preventDefault();
            setLink(pasted);
            convert(pasted);
          }}
        />
        <button disabled={loading}>{loading ? "Finding..." : "Find"}</button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <section>
          <h2>{result.title}</h2>
          <p className="hint">{result.artist}</p>
          {(Object.keys(NAMES) as Service[])
            .filter((service) => service !== result.from)
            .map((service) => {
              const { url, exact } = result.links[service];
              return (
                <a key={service} href={url} className={`link ${service}`}>
                  {exact ? `Open in ${NAMES[service]}` : `Search in ${NAMES[service]}`}
                </a>
              );
            })}
        </section>
      )}
    </main>
  );
}
