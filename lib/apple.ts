import { albumSearch, firstArtist, pickAlbum, pickBest, type Album, type Track } from "./match";

type ItunesSong = {
  kind?: string;
  trackName: string;
  artistName: string;
  trackTimeMillis?: number;
  trackViewUrl: string;
};

type ItunesAlbum = {
  wrapperType?: string;
  collectionName: string;
  artistName: string;
  trackCount?: number;
  collectionViewUrl: string;
};

async function lookup(path: string) {
  const res = await fetch(`https://itunes.apple.com${path}`);
  if (!res.ok) throw new Error(`Apple Music request failed (${res.status}).`);
  return (await res.json()).results;
}

async function itunes(path: string): Promise<ItunesSong[]> {
  return (await lookup(path)).filter((r: ItunesSong) => r.kind === "song");
}

async function itunesAlbums(path: string): Promise<ItunesAlbum[]> {
  return (await lookup(path)).filter((r: ItunesAlbum) => r.wrapperType === "collection");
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

function toAlbum(a: ItunesAlbum): Album {
  return {
    title: a.collectionName,
    artist: a.artistName,
    trackCount: a.trackCount,
    url: a.collectionViewUrl.replace(/[?&]uo=\d+/, ""),
  };
}

export async function getAppleAlbum(id: string, country: string): Promise<Album> {
  const [album] = await itunesAlbums(`/lookup?id=${id}&country=${country}`);
  if (!album) throw new Error("This album was not found on Apple Music.");
  return toAlbum(album);
}

// Search by UPC first. One UPC can return more than one edition, so every result is checked.
export async function findAppleAlbum(source: Album, country: string) {
  if (source.upc) {
    const match = pickAlbum(source, (await itunesAlbums(`/lookup?upc=${source.upc}&country=${country}`)).map(toAlbum));
    if (match) return match;
  }
  const term = encodeURIComponent(albumSearch(source));
  const albums = await itunesAlbums(`/search?term=${term}&entity=album&limit=10&country=${country}`);
  return pickAlbum(source, albums.map(toAlbum));
}
