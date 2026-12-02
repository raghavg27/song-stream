import { findAppleAlbum, findOnApple, getAppleAlbum, getAppleTrack } from "@/lib/apple";
import { firstArtist, parseLink, type Album, type Link, type Service } from "@/lib/match";
import { findOnSpotify, findSpotifyAlbum, getSpotifyAlbum, getSpotifyTrack } from "@/lib/spotify";
import { findOnYoutube, findYoutubeAlbum, getYoutubeAlbum, getYoutubeTrack } from "@/lib/youtube";

type Found = { url: string; otherEdition?: boolean } | undefined;
type Result = { title: string; artist: string; found: Record<Service, Found> };

// A failed search on one service must not stop the other results.
function safe<T>(promise: Promise<T>) {
  return promise.catch((error) => {
    console.error(error);
    return undefined;
  });
}

const searchUrl: Record<Service, (q: string, country: string) => string> = {
  spotify: (q) => `https://open.spotify.com/search/${encodeURIComponent(q)}`,
  apple: (q, country) => `https://music.apple.com/${country}/search?term=${encodeURIComponent(q)}`,
  youtube: (q) => `https://music.youtube.com/search?q=${encodeURIComponent(q)}`,
};

async function findSong(link: Link, country: string): Promise<Result> {
  const source =
    link.service === "spotify"
      ? await getSpotifyTrack(link.id)
      : link.service === "apple"
        ? await getAppleTrack(link.id, country)
        : await getYoutubeTrack(link.id);

  // Spotify is the only free source of ISRC codes, so find the Spotify match before searching YouTube Music.
  const applePromise = link.service === "apple" ? source : safe(findOnApple(source, country));
  const spotify = link.service === "spotify" ? source : await safe(findOnSpotify(source));
  const youtube = link.service === "youtube" ? source : await safe(findOnYoutube(source, spotify?.isrc));
  const apple = await applePromise;

  return { title: source.title, artist: source.artist, found: { spotify, apple, youtube } };
}

async function findAlbum(link: Link, country: string): Promise<Result> {
  const source =
    link.service === "spotify"
      ? await getSpotifyAlbum(link.id)
      : link.service === "apple"
        ? await getAppleAlbum(link.id, country)
        : await getYoutubeAlbum(link.id);

  const find = (service: Service, search: (album: Album) => Promise<{ album: Album; sameEdition: boolean } | undefined>) =>
    link.service === service
      ? source
      : safe(search(source)).then((match) => match && { url: match.album.url, otherEdition: !match.sameEdition });

  const [spotify, apple, youtube] = await Promise.all([
    find("spotify", findSpotifyAlbum),
    find("apple", (album) => findAppleAlbum(album, country)),
    find("youtube", findYoutubeAlbum),
  ]);
  return { title: source.title, artist: source.artist, found: { spotify, apple, youtube } };
}

export async function GET(request: Request) {
  const link = parseLink(new URL(request.url).searchParams.get("url") ?? "");
  if (!link) {
    return Response.json(
      { error: "Paste a song or album link from Spotify, Apple Music or YouTube Music." },
      { status: 400 },
    );
  }
  const country = link.country ?? request.headers.get("x-vercel-ip-country")?.toLowerCase() ?? "us";

  try {
    const { title, artist, found } = link.kind === "album" ? await findAlbum(link, country) : await findSong(link, country);

    const query = `${title} ${firstArtist(artist)}`;
    const links = Object.fromEntries(
      (Object.keys(found) as Service[]).map((service) => {
        const match = found[service];
        return [
          service,
          match
            ? { url: match.url, exact: true, ...(match.otherEdition && { otherEdition: true }) }
            : { url: searchUrl[service](query, country), exact: false },
        ];
      }),
    );

    return Response.json({ kind: link.kind, title, artist, from: link.service, links });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: 502 });
  }
}
