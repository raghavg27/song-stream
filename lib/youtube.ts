import { albumSearch, cleanYoutube, firstArtist, parseDuration, pickAlbum, pickBest, type Album, type Track } from "./match";

// YouTube Music has no public API. These are the calls its own web app makes.
const CONTEXT = { client: { clientName: "WEB_REMIX", clientVersion: "1.20241127.01.00", hl: "en" } };
const SONGS_ONLY = "EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D";
const ALBUMS_ONLY = "EgWKAQIYAWoKEAkQAxAEEAkQBQ%3D%3D";

type Run = { text: string; navigationEndpoint?: { watchEndpoint?: { videoId?: string } } };
type ListItem = {
  playlistItemData?: { videoId?: string };
  navigationEndpoint?: { browseEndpoint?: { browseId?: string } };
  flexColumns: { musicResponsiveListItemFlexColumnRenderer: { text: { runs?: Run[] } } }[];
};

async function call(endpoint: string, body: object) {
  const res = await fetch(`https://music.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ context: CONTEXT, ...body }),
  });
  if (!res.ok) throw new Error(`YouTube Music request failed (${res.status}).`);
  return res.json();
}

type AlbumHeader = { title: { runs?: Run[] }; straplineTextOne?: { runs?: Run[] }; secondSubtitle?: { runs?: Run[] } };

function findItems<T = ListItem>(node: unknown, name = "musicResponsiveListItemRenderer", out: T[] = []): T[] {
  if (Array.isArray(node)) node.forEach((n) => findItems(n, name, out));
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (key === name) out.push(value as T);
      else findItems(value, name, out);
    }
  }
  return out;
}

function text(runs: Run[] = []): string {
  return runs.map((r) => r.text).join("");
}

function toTrack(item: ListItem): Track | undefined {
  const [titleRuns, infoRuns] = item.flexColumns.map((c) => c.musicResponsiveListItemFlexColumnRenderer.text.runs ?? []);
  const id = item.playlistItemData?.videoId ?? titleRuns?.[0]?.navigationEndpoint?.watchEndpoint?.videoId;
  if (!id || !titleRuns?.length || !infoRuns?.length) return undefined;
  const info = infoRuns.map((r) => r.text).join("").split(" • ");
  return {
    title: titleRuns.map((r) => r.text).join(""),
    artist: info[0],
    durationMs: parseDuration(info[info.length - 1]),
    url: `https://music.youtube.com/watch?v=${id}`,
  };
}

async function search(query: string): Promise<Track[]> {
  const data = await call("search", { query, params: SONGS_ONLY });
  return findItems(data).map(toTrack).filter((t): t is Track => t !== undefined);
}

export async function getYoutubeTrack(id: string): Promise<Track> {
  const details = (await call("player", { videoId: id })).videoDetails;
  if (!details) throw new Error("This video was not found on YouTube.");
  return {
    ...cleanYoutube(details.title, details.author),
    durationMs: Number(details.lengthSeconds) * 1000,
    url: `https://music.youtube.com/watch?v=${id}`,
  };
}

// Search by ISRC first. YouTube Music returns unrelated songs for unknown codes, so every result is checked.
export async function findOnYoutube(source: Track, isrc?: string): Promise<Track | undefined> {
  if (isrc) {
    const match = pickBest(source, await search(isrc));
    if (match) return match;
  }
  return pickBest(source, await search(`${source.title} ${firstArtist(source.artist)}`));
}

// An OLAK5uy_ playlist is the play list of an album. Its page holds the MPREb_ ID of the album page.
export async function getYoutubeAlbum(id: string): Promise<Album> {
  const browseId = id.startsWith("OLAK5uy_")
    ? JSON.stringify(await call("browse", { browseId: `VL${id}` })).match(/"(MPREb_[^"]+)"/)?.[1]
    : id;
  const [header] = browseId ? findItems<AlbumHeader>(await call("browse", { browseId }), "musicResponsiveHeaderRenderer") : [];
  if (!header) throw new Error("This album was not found on YouTube Music.");
  const count = parseInt(text(header.secondSubtitle?.runs));
  return {
    title: text(header.title.runs),
    artist: text(header.straplineTextOne?.runs),
    trackCount: Number.isNaN(count) ? undefined : count,
    url: `https://music.youtube.com/browse/${browseId}`,
  };
}

// Each search result reads "Album • Artist • Year". The results do not give the number of songs.
export async function findYoutubeAlbum(source: Album) {
  const data = await call("search", { query: albumSearch(source), params: ALBUMS_ONLY });
  const albums = findItems(data).flatMap((item): Album[] => {
    const [title, info] = item.flexColumns.map((c) => text(c.musicResponsiveListItemFlexColumnRenderer.text.runs));
    const browseId = item.navigationEndpoint?.browseEndpoint?.browseId;
    const artist = info?.split(" • ")[1];
    return browseId && title && artist ? [{ title, artist, url: `https://music.youtube.com/browse/${browseId}` }] : [];
  });
  return pickAlbum(source, albums);
}
