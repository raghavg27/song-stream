import { albumSearch, firstArtist, pickAlbum, pickBest, type Album, type Track } from "./match";

type SpotifyTrack = {
  name: string;
  artists: { name: string }[];
  duration_ms: number;
  external_ids?: { isrc?: string };
  external_urls: { spotify: string };
};

type SpotifyAlbum = {
  name: string;
  artists: { name: string }[];
  total_tracks: number;
  external_ids?: { upc?: string };
  external_urls: { spotify: string };
};

let token: { value: string; expires: number } | undefined;

async function getToken(): Promise<string> {
  if (token && Date.now() < token.expires) return token.value;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Spotify keys are not set. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`Spotify login failed (${res.status}).`);
  const data = await res.json();
  token = { value: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return token.value;
}

async function api(path: string) {
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${await getToken()}` },
  });
  if (!res.ok) throw new Error(`Spotify request failed (${res.status}).`);
  return res.json();
}

function toTrack(t: SpotifyTrack): Track {
  return {
    title: t.name,
    artist: t.artists.map((a) => a.name).join(", "),
    durationMs: t.duration_ms,
    isrc: t.external_ids?.isrc,
    url: t.external_urls.spotify,
  };
}

export async function getSpotifyTrack(id: string): Promise<Track> {
  return toTrack(await api(`/tracks/${id}`));
}

export async function findOnSpotify(source: Track): Promise<Track | undefined> {
  const q = encodeURIComponent(`${source.title} ${firstArtist(source.artist)}`);
  const data = await api(`/search?type=track&limit=10&q=${q}`);
  return pickBest(source, data.tracks.items.map(toTrack));
}

function toAlbum(a: SpotifyAlbum): Album {
  return {
    title: a.name,
    artist: a.artists.map((artist) => artist.name).join(", "),
    trackCount: a.total_tracks,
    upc: a.external_ids?.upc,
    url: a.external_urls.spotify,
  };
}

export async function getSpotifyAlbum(id: string): Promise<Album> {
  return toAlbum(await api(`/albums/${id}`));
}

export async function findSpotifyAlbum(source: Album) {
  const q = encodeURIComponent(albumSearch(source));
  const data = await api(`/search?type=album&limit=10&q=${q}`);
  return pickAlbum(source, data.albums.items.map(toAlbum));
}
