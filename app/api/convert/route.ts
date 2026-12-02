import { findOnApple, getAppleTrack } from "@/lib/apple";
import { firstArtist, parseLink, type Service, type Track } from "@/lib/match";
import { findOnSpotify, getSpotifyTrack } from "@/lib/spotify";
import { findOnYoutube, getYoutubeTrack } from "@/lib/youtube";

// A failed search on one service must not stop the other results.
function safe(promise: Promise<Track | undefined>) {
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

export async function GET(request: Request) {
  const link = parseLink(new URL(request.url).searchParams.get("url") ?? "");
  if (!link) {
    return Response.json(
      { error: "Paste a song link from Spotify, Apple Music or YouTube Music." },
      { status: 400 },
    );
  }
  const country = link.country ?? request.headers.get("x-vercel-ip-country")?.toLowerCase() ?? "us";

  try {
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

    const query = `${source.title} ${firstArtist(source.artist)}`;
    const found = { spotify, apple, youtube };
    const links = Object.fromEntries(
      (Object.keys(found) as Service[]).map((service) => {
        const match = found[service];
        return [service, match ? { url: match.url, exact: true } : { url: searchUrl[service](query, country), exact: false }];
      }),
    );

    return Response.json({ title: source.title, artist: source.artist, from: link.service, links });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: 502 });
  }
}
