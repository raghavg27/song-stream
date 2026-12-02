import { firstArtist, pickBest, type Track } from "./match";

type ItunesSong = {
  kind?: string;
  trackName: string;
  artistName: string;
  trackTimeMillis?: number;
  trackViewUrl: string;
};

async function itunes(path: string): Promise<ItunesSong[]> {
  const res = await fetch(`https://itunes.apple.com${path}`);
  if (!res.ok) throw new Error(`Apple Music request failed (${res.status}).`);
  const data = await res.json();
  return data.results.filter((r: ItunesSong) => r.kind === "song");
}

function toTrack(s: ItunesSong): Track {
  return {
    title: s.trackName,
    artist: s.artistName,
    durationMs: s.trackTimeMillis,
    url: s.trackViewUrl.replace(/[?&]uo=\d+/, ""),
  };
}

export async function getAppleTrack(id: string, country: string): Promise<Track> {
  const [song] = await itunes(`/lookup?id=${id}&country=${country}`);
  if (!song) throw new Error("This song was not found on Apple Music.");
  return toTrack(song);
}

export async function findOnApple(source: Track, country: string): Promise<Track | undefined> {
  const term = encodeURIComponent(`${source.title} ${firstArtist(source.artist)}`);
  const songs = await itunes(`/search?term=${term}&entity=song&limit=10&country=${country}`);
  return pickBest(source, songs.map(toTrack));
}
