import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanYoutube, parseDuration, parseLink, pickBest, type Track } from "./match.ts";

test("parseLink reads Spotify track links", () => {
  assert.deepEqual(parseLink("https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc"), {
    service: "spotify",
    id: "4cOdK2wGLETKBW3PvgPWqT",
  });
  assert.deepEqual(parseLink("https://open.spotify.com/intl-de/track/4cOdK2wGLETKBW3PvgPWqT"), {
    service: "spotify",
    id: "4cOdK2wGLETKBW3PvgPWqT",
  });
});

test("parseLink reads Apple Music album and song links", () => {
  assert.deepEqual(parseLink("https://music.apple.com/in/album/never-gonna-give-you-up/1773292758?i=1773293184"), {
    service: "apple",
    id: "1773293184",
    country: "in",
  });
  assert.deepEqual(parseLink("https://music.apple.com/us/song/never-gonna-give-you-up/1773293184"), {
    service: "apple",
    id: "1773293184",
    country: "us",
  });
});

test("parseLink reads YouTube Music and YouTube links", () => {
  const expected = { service: "youtube", id: "dQw4w9WgXcQ" };
  assert.deepEqual(parseLink("https://music.youtube.com/watch?v=dQw4w9WgXcQ&si=xyz"), expected);
  assert.deepEqual(parseLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), expected);
  assert.deepEqual(parseLink("https://youtu.be/dQw4w9WgXcQ?si=xyz"), expected);
});

test("parseLink rejects other links", () => {
  assert.equal(parseLink("not a link"), null);
  assert.equal(parseLink("https://open.spotify.com/album/123"), null);
  assert.equal(parseLink("https://music.apple.com/us/album/some-album/1773292758"), null);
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
