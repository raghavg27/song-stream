import { test } from "node:test";
import assert from "node:assert/strict";
import { albumSearch, cleanYoutube, parseDuration, parseLink, pickAlbum, pickBest, type Album, type Track } from "./match.ts";

test("parseLink reads Spotify track links", () => {
  assert.deepEqual(parseLink("https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc"), {
    service: "spotify",
    kind: "song",
    id: "4cOdK2wGLETKBW3PvgPWqT",
  });
  assert.deepEqual(parseLink("https://open.spotify.com/intl-de/track/4cOdK2wGLETKBW3PvgPWqT"), {
    service: "spotify",
    kind: "song",
    id: "4cOdK2wGLETKBW3PvgPWqT",
  });
});

test("parseLink reads Apple Music album and song links", () => {
  assert.deepEqual(parseLink("https://music.apple.com/in/album/never-gonna-give-you-up/1773292758?i=1773293184"), {
    service: "apple",
    kind: "song",
    id: "1773293184",
    country: "in",
  });
  assert.deepEqual(parseLink("https://music.apple.com/us/song/never-gonna-give-you-up/1773293184"), {
    service: "apple",
    kind: "song",
    id: "1773293184",
    country: "us",
  });
});

test("parseLink reads YouTube Music and YouTube links", () => {
  const expected = { service: "youtube", kind: "song", id: "dQw4w9WgXcQ" };
  assert.deepEqual(parseLink("https://music.youtube.com/watch?v=dQw4w9WgXcQ&si=xyz"), expected);
  assert.deepEqual(parseLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), expected);
  assert.deepEqual(parseLink("https://youtu.be/dQw4w9WgXcQ?si=xyz"), expected);
});

test("parseLink reads album links", () => {
  assert.deepEqual(parseLink("https://open.spotify.com/album/0ETFjACtuP2ADo6LFhL6HN?si=abc"), {
    service: "spotify",
    kind: "album",
    id: "0ETFjACtuP2ADo6LFhL6HN",
  });
  assert.deepEqual(parseLink("https://open.spotify.com/intl-de/album/0ETFjACtuP2ADo6LFhL6HN"), {
    service: "spotify",
    kind: "album",
    id: "0ETFjACtuP2ADo6LFhL6HN",
  });
  assert.deepEqual(parseLink("https://music.apple.com/us/album/abbey-road-remastered/1441164426"), {
    service: "apple",
    kind: "album",
    id: "1441164426",
    country: "us",
  });
  assert.deepEqual(parseLink("https://music.youtube.com/browse/MPREb_LQwx7Jq6u9H"), {
    service: "youtube",
    kind: "album",
    id: "MPREb_LQwx7Jq6u9H",
  });
  const playlist = { service: "youtube", kind: "album", id: "OLAK5uy_l4Z8njnOK_Q-MOVqKoq9tU98JqO20Mvnw" };
  assert.deepEqual(parseLink("https://music.youtube.com/playlist?list=OLAK5uy_l4Z8njnOK_Q-MOVqKoq9tU98JqO20Mvnw&si=x"), playlist);
  assert.deepEqual(parseLink("https://www.youtube.com/playlist?list=OLAK5uy_l4Z8njnOK_Q-MOVqKoq9tU98JqO20Mvnw"), playlist);
});

test("parseLink rejects other links", () => {
  assert.equal(parseLink("not a link"), null);
  assert.equal(parseLink("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"), null);
  assert.equal(parseLink("https://music.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG"), null);
  assert.equal(parseLink("https://music.youtube.com/browse/UCc4K7bAqpdBP8jh1j9XZAww"), null);
  assert.equal(parseLink("https://example.com/watch?v=abc"), null);
});

test("parseDuration converts clock text to milliseconds", () => {
  assert.equal(parseDuration("3:34"), 214000);
  assert.equal(parseDuration("1:02:03"), 3723000);
  assert.equal(parseDuration("Whenever You Need Somebody"), undefined);
});

test("cleanYoutube splits 'Artist - Title' video names", () => {
  assert.deepEqual(cleanYoutube("Never Gonna Give You Up", "Rick Astley - Topic"), {
    title: "Never Gonna Give You Up",
    artist: "Rick Astley",
  });
  assert.deepEqual(cleanYoutube("Rick Astley - Never Gonna Give You Up (Official Video)", "Rick Astley"), {
    title: "Never Gonna Give You Up (Official Video)",
    artist: "Rick Astley",
  });
  assert.deepEqual(cleanYoutube("Rick Astley - Never Gonna Give You Up", "RickAstleyVEVO"), {
    title: "Never Gonna Give You Up",
    artist: "Rick Astley",
  });
});

const source: Track = { title: "Never Gonna Give You Up", artist: "Rick Astley", durationMs: 213000, url: "src" };

test("pickBest prefers title, artist and length all matching", () => {
  const best = pickBest(source, [
    { title: "Never Gonna Give You Up", artist: "Cover Band", durationMs: 190000, url: "cover" },
    { title: "Never Gonna Give You Up (Live)", artist: "Rick Astley", durationMs: 260000, url: "live" },
    { title: "Never Gonna Give You Up - Remastered 2022", artist: "Rick Astley", durationMs: 214000, url: "right" },
  ]);
  assert.equal(best?.url, "right");
});

test("pickBest ignores extras like feat. and brackets, and accents", () => {
  const s: Track = { title: "Despacito (feat. Daddy Yankee)", artist: "Luis Fonsi, Daddy Yankee", durationMs: 229000, url: "s" };
  const best = pickBest(s, [{ title: "Despacito", artist: "Luis Fonsi & Daddy Yankee", durationMs: 228000, url: "ok" }]);
  assert.equal(best?.url, "ok");
  const accent = pickBest({ title: "Café", artist: "Beyoncé", url: "s" }, [{ title: "Cafe", artist: "Beyonce", url: "ok" }]);
  assert.equal(accent?.url, "ok");
});

test("pickBest works with non-Latin titles", () => {
  const s: Track = { title: "तुम ही हो", artist: "Arijit Singh", durationMs: 262000, url: "s" };
  const best = pickBest(s, [{ title: "तुम ही हो", artist: "Arijit Singh", durationMs: 262000, url: "ok" }]);
  assert.equal(best?.url, "ok");
});

test("pickBest returns nothing when the title or both artist and length differ", () => {
  assert.equal(pickBest(source, [{ title: "Together Forever", artist: "Rick Astley", durationMs: 213000, url: "x" }]), undefined);
  assert.equal(pickBest(source, [{ title: "Never Gonna Give You Up", artist: "Someone Else", durationMs: 150000, url: "x" }]), undefined);
});

const album: Album = { title: "Abbey Road (Remastered)", artist: "The Beatles", trackCount: 17, url: "src" };

test("pickAlbum prefers the same edition", () => {
  const best = pickAlbum(album, [
    { title: "Abbey Road (Super Deluxe Edition) [2019 Remix & Remaster]", artist: "The Beatles", trackCount: 40, url: "deluxe" },
    { title: "Abbey Road (Remastered)", artist: "The Beatles", trackCount: 19, url: "same" },
  ]);
  assert.deepEqual(best, { album: { title: "Abbey Road (Remastered)", artist: "The Beatles", trackCount: 19, url: "same" }, sameEdition: true });
});

test("pickAlbum accepts another edition when the same one is missing", () => {
  const best = pickAlbum(album, [
    { title: "Abbey Road (Super Deluxe Edition)", artist: "The Beatles", trackCount: 40, url: "deluxe" },
    { title: "Abbey Road - 2019 Mix", artist: "The Beatles", trackCount: 17, url: "mix" },
  ]);
  assert.equal(best?.album.url, "mix");
  assert.equal(best?.sameEdition, false);
});

test("pickAlbum rejects tributes and other artists", () => {
  assert.equal(
    pickAlbum(album, [
      { title: "Abbey Road - A Tribute to the Beatles", artist: "Various Artists", trackCount: 20, url: "tribute" },
      { title: "Abbey Road", artist: "Various Artists", trackCount: 17, url: "various" },
      { title: "Let It Be", artist: "The Beatles", trackCount: 12, url: "other" },
    ]),
    undefined,
  );
});

test("pickAlbum works when the song count is not known", () => {
  const best = pickAlbum(album, [{ title: "Abbey Road (Remastered)", artist: "The Beatles", url: "yt" }]);
  assert.equal(best?.album.url, "yt");
  assert.equal(best?.sameEdition, true);
});

test("albumSearch leaves out the edition words", () => {
  assert.equal(albumSearch({ title: "Abbey Road (2019 Mix)", artist: "The Beatles", url: "s" }), "abbey road The Beatles");
  assert.equal(albumSearch({ title: "Rumours - Super Deluxe", artist: "Fleetwood Mac, Someone", url: "s" }), "rumours Fleetwood Mac");
});

test("pickAlbum treats extra words that are not edition words as the same edition", () => {
  const s: Album = { title: "Aashiqui 2 (Original Motion Picture Soundtrack)", artist: "Mithoon", url: "s" };
  assert.equal(pickAlbum(s, [{ title: "Aashiqui 2", artist: "Mithoon", url: "ok" }])?.sameEdition, true);
  assert.equal(pickAlbum(s, [{ title: "Aashiqui 2 (Deluxe)", artist: "Mithoon", url: "ok" }])?.sameEdition, false);
});
