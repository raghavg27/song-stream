export type Service = "spotify" | "apple" | "youtube";

export type Track = {
  title: string;
  artist: string;
  durationMs?: number;
  isrc?: string;
  url: string;
};

export type Kind = "song" | "album";

export type Album = {
  title: string;
  artist: string;
  trackCount?: number;
  upc?: string;
  url: string;
};

export type Link = { service: Service; kind: Kind; id: string; country?: string };

// Versions of one recording can differ by a few seconds between services.
const DURATION_TOLERANCE_MS = 5000;

export function parseLink(input: string): Link | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");

  if (host === "open.spotify.com") {
    const match = url.pathname.match(/\/(track|album)\/([A-Za-z0-9]+)/);
    return match ? { service: "spotify", kind: match[1] === "track" ? "song" : "album", id: match[2] } : null;
  }
  if (host === "music.apple.com" || host === "geo.music.apple.com") {
    const song = url.searchParams.get("i") ?? url.pathname.match(/\/song\/(?:[^/]+\/)?(\d+)/)?.[1];
    const album = url.pathname.match(/\/album\/(?:[^/]+\/)?(\d+)/)?.[1];
    const id = song ?? album;
    const country = url.pathname.split("/")[1];
    if (!id) return null;
    const link: Link = { service: "apple", kind: song ? "song" : "album", id };
    return /^[a-z]{2}$/.test(country) ? { ...link, country } : link;
  }
  if (host === "music.youtube.com" || host === "youtube.com") {
    const id = url.searchParams.get("v");
    if (id) return { service: "youtube", kind: "song", id };
    // Only playlists that start with OLAK5uy_ and pages that start with MPREb_ are albums.
    const album = url.searchParams.get("list") ?? url.pathname.match(/^\/browse\/(.+)/)?.[1];
    return album && /^(OLAK5uy_|MPREb_)/.test(album) ? { service: "youtube", kind: "album", id: album } : null;
  }
  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    return id ? { service: "youtube", kind: "song", id } : null;
  }
  return null;
}

export function parseDuration(text: string): number | undefined {
  if (!/^\d+(:\d{2}){1,2}$/.test(text)) return undefined;
  return text.split(":").reduce((total, part) => total * 60 + Number(part), 0) * 1000;
}

export function firstArtist(artist: string): string {
  return artist.split(/,|&| x | feat\.? | ft\.? /i)[0].trim();
}

function basic(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

function normalize(text: string): string {
  const stripped = basic(
    text
      .replace(/\(.*?\)|\[.*?\]/g, " ")
      .replace(/\s-\s.*\b(remaster|remastered|version|edit|mix|live|mono|stereo|from|deluxe|edition|expanded|anniversary)\b.*$/i, "")
      .replace(/\s(feat|ft)\.?\s.*$/i, ""),
  );
  return stripped || basic(text);
}

export function cleanYoutube(title: string, author: string): { title: string; artist: string } {
  const artist = author.replace(/\s*-\s*Topic$/i, "").trim();
  const dash = title.indexOf(" - ");
  if (dash > 0) {
    const left = title.slice(0, dash);
    if (/vevo$/i.test(artist) || normalize(left).includes(normalize(firstArtist(artist)))) {
      return { title: title.slice(dash + 3), artist: left };
    }
  }
  return { title, artist };
}

function sameArtist(source: string, candidate: string): boolean {
  const artist = normalize(firstArtist(source));
  const a = normalize(candidate);
  return a.includes(artist) || artist.includes(normalize(firstArtist(candidate)));
}

// Returns the candidate with the same title and the same artist and/or length.
export function pickBest(source: Track, candidates: Track[]): Track | undefined {
  const title = normalize(source.title);
  let best: Track | undefined;
  let bestScore = 0;

  for (const c of candidates) {
    const t = normalize(c.title);
    if (!t || !(t === title || t.includes(title) || title.includes(t))) continue;
    const artistOk = sameArtist(source.artist, c.artist);
    const durationOk =
      source.durationMs !== undefined &&
      c.durationMs !== undefined &&
      Math.abs(source.durationMs - c.durationMs) <= DURATION_TOLERANCE_MS;
    const score = (artistOk ? 2 : 0) + (durationOk ? 1 : 0);
    if (score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

const EDITION_WORDS = /\b(deluxe|edition|expanded|anniversary|remaster|remastered|remix|mix|version|live|mono|stereo)\b/i;

// Services find more albums when the search has no edition words.
export function albumSearch(album: Album): string {
  return `${normalize(album.title)} ${firstArtist(album.artist)}`;
}

// Returns the same edition of the album if there is one. If not, returns another edition,
// such as the Deluxe edition. The album name without the edition words and the artist must match.
export function pickAlbum(source: Album, candidates: Album[]): { album: Album; sameEdition: boolean } | undefined {
  const core = normalize(source.title);
  const full = basic(source.title);
  let best: { album: Album; sameEdition: boolean } | undefined;
  let bestGap = Infinity;

  for (const c of candidates) {
    if (normalize(c.title) !== core || !sameArtist(source.artist, c.artist)) continue;
    // "Aashiqui 2" and "Aashiqui 2 (Original Motion Picture Soundtrack)" are the same edition.
    const sameEdition =
      basic(c.title) === full || (!EDITION_WORDS.test(source.title) && !EDITION_WORDS.test(c.title));
    // Services can count the songs of one album differently, so the count only decides between candidates.
    const gap =
      source.trackCount !== undefined && c.trackCount !== undefined ? Math.abs(source.trackCount - c.trackCount) : Infinity;
    if (!best || (sameEdition && !best.sameEdition) || (sameEdition === best.sameEdition && gap < bestGap)) {
      best = { album: c, sameEdition };
      bestGap = gap;
    }
  }
  return best;
}
