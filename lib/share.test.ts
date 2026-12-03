import { test } from "node:test";
import assert from "node:assert/strict";
import { sharedInput } from "./share.ts";

test("sharedInput takes the link from Spotify share text", () => {
  const params = new URLSearchParams({ text: "Song by Artist https://open.spotify.com/track/abc?si=1" });
  assert.equal(sharedInput(params), "https://open.spotify.com/track/abc?si=1");
});

test("sharedInput prefers the url parameter", () => {
  const params = new URLSearchParams({ url: "https://music.apple.com/us/song/x/1", text: "https://example.com" });
  assert.equal(sharedInput(params), "https://music.apple.com/us/song/x/1");
});

test("sharedInput removes punctuation at the end of a link", () => {
  const params = new URLSearchParams({ text: "Listen (https://music.youtube.com/watch?v=abc)." });
  assert.equal(sharedInput(params), "https://music.youtube.com/watch?v=abc");
});

test("sharedInput returns the text when there is no link", () => {
  assert.equal(sharedInput(new URLSearchParams({ title: "  Some song  " })), "Some song");
});

test("sharedInput returns null when nothing is shared", () => {
  assert.equal(sharedInput(new URLSearchParams("")), null);
  assert.equal(sharedInput(new URLSearchParams({ text: " " })), null);
});
