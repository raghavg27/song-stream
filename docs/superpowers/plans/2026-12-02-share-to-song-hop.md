# Share to Song Hop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Song Hop installable, put it in the Android Share menu (and the iPhone Share menu through a Shortcut), and use the icon in every place an app or a site can show one.

**Architecture:** A Next.js manifest (`app/manifest.ts`) declares a GET share target on `/`. The page reads `url`, `text` and `title` from the address on the first load, finds the link with a small tested function, starts the search and removes the parameters. Icon and preview images are static files made from the mark in `app/icon.svg`.

**Tech Stack:** Next.js 16 (App Router metadata files), React 19, Node test runner, headless Chrome to render PNG files.

**Spec:** `docs/superpowers/specs/2026-12-02-share-to-song-hop-design.md`

## Global Constraints

- No service worker. No offline use.
- Share target: `action: "/"`, `method: "GET"`, parameters `title`, `text`, `url`.
- Icons come from the mark in `app/icon.svg`: path `M3.5 23Q8 -5 12.5 23Q16 5 19.5 23Q22 14 24.5 23`, circle `cx 28.2 cy 21.6 r 2.4`, stroke width 3, round caps and joins. Tile `#18181b`, mark `#fafafa`.
- Theme color and background color: `#0c0c0e` (the dark surface color).
- Render PNG files with headless Chrome. ImageMagick does not draw the curved path.
- Commits: `<type>(<scope>): <description>`, no AI attribution, local only.
- Documentation and displayed text: simple English (ASD-STE100), no contractions, no em dashes.

## Review Focus

- Spotify shares text with a link inside it ("Song by Artist https://open.spotify.com/track/...?si=..."). The page must search the link, not the full text. Test in Task 1.
- A shared item with no link (for example only a title). The page must show "Link not supported", not do nothing. Test in Task 1.
- A link that ends with punctuation in shared text ("...?si=abc." or "(https://...)"). The link must not include the punctuation. Test in Task 1.
- A reload after a shared search. It must not search again. Check in Task 2.
- A `spotify.link/...` short link. It is not supported yet. The user tests this on a phone after deploy (see the spec risk).

---

### Task 1: Find the shared link

**Files:**
- Create: `lib/share.ts`
- Test: `lib/share.test.ts`

**Interfaces:**
- Produces: `sharedInput(params: URLSearchParams): string | null`. Returns the first `http` or `https` link in `url`, then `text`, then `title`. If none of them has a link, returns the first non-empty value, trimmed. Returns `null` when all three are missing or empty.

- [ ] **Step 1: Write the failing tests**

```ts
test("sharedInput takes the link from Spotify share text", () => {
  const params = new URLSearchParams({ text: "Song by Artist https://open.spotify.com/track/abc?si=1" });
  assert.equal(sharedInput(params), "https://open.spotify.com/track/abc?si=1");
});
test("sharedInput prefers the url parameter", () => {
  const params = new URLSearchParams({ url: "https://music.apple.com/us/song/x/1", text: "https://example.com" });
  assert.equal(sharedInput(params), "https://music.apple.com/us/song/x/1");
});
test("sharedInput removes punctuation at the end of a link", () => {
  assert.equal(sharedInput(new URLSearchParams({ text: "Listen (https://music.youtube.com/watch?v=abc)." })), "https://music.youtube.com/watch?v=abc");
});
test("sharedInput returns the text when there is no link", () => {
  assert.equal(sharedInput(new URLSearchParams({ title: "  Some song  " })), "Some song");
});
test("sharedInput returns null when nothing is shared", () => {
  assert.equal(sharedInput(new URLSearchParams("")), null);
  assert.equal(sharedInput(new URLSearchParams({ text: " " })), null);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, `sharedInput` not found.
- [ ] **Step 3: Implement `sharedInput` in `lib/share.ts`.** Match links with `/https?:\/\/\S+/`, then remove trailing `.,;:!?)]}'"`.
- [ ] **Step 4: Run `npm test`.** Expected: all tests PASS.
- [ ] **Step 5: Commit** `feat(share): find the link in shared text`.

### Task 2: Start a search from a shared item

**Files:**
- Modify: `app/page.tsx` (the `Home` component)

**Interfaces:**
- Consumes: `sharedInput` from Task 1, the existing `convert(value: string)`.

- [ ] **Step 1: Add a `useEffect` that runs once on mount.** It calls `sharedInput(new URLSearchParams(location.search))`. If the result is not `null`, it calls `setLink(result)`, `convert(result)` and `history.replaceState(null, "", location.pathname)`.
- [ ] **Step 2: Run `npm run build`.** Expected: build passes.
- [ ] **Step 3: Check in a browser** with `npm run start`. Open `/?text=Song%20https%3A%2F%2Fopen.spotify.com%2Ftrack%2Fabc`. Expected: the field shows the link, a search starts, the address becomes `/`. Reload. Expected: no new search. Open `/?title=hello`. Expected: "Link not supported".
- [ ] **Step 4: Commit** `feat(share): search a shared link when the page opens`.

### Task 3: Make the app installable with a share target

**Files:**
- Create: `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `app/manifest.ts`

- [ ] **Step 1: Render the PNG icons with headless Chrome.** `icon-192.png` and `icon-512.png`: full square tile, mark scaled to 62% and centered (same as `app/apple-icon.png`). `icon-maskable-512.png`: full square tile, mark scaled to 50% so it stays inside the 80% safe circle. Open each PNG and check the curve is drawn.
- [ ] **Step 2: Create `app/manifest.ts`** returning `MetadataRoute.Manifest`: `name: "Song Hop"`, `short_name: "Song Hop"`, the description from `app/layout.tsx`, `start_url: "/"`, `display: "standalone"`, both colors `#0c0c0e`, the three icons (the maskable one with `purpose: "maskable"`), and the share target from Global Constraints.
- [ ] **Step 3: Run `npm run build`, then `npm run start`.** `curl -s localhost:3000/manifest.webmanifest`. Expected: JSON with `share_target`. The page HTML has `<link rel="manifest" ...>`.
- [ ] **Step 4: Commit** `feat(app): make Song Hop installable with a share target`.

### Task 4: Link preview image

**Files:**
- Create: `app/opengraph-image.png` (1200 by 630), `app/opengraph-image.alt.txt`

- [ ] **Step 1: Render with headless Chrome.** Background `#0c0c0e`. Left: the tile with the mark, about 220 pixels. Right: "Song Hop" in Space Grotesk 700 and the line "The same song on Spotify, Apple Music and YouTube Music." in Instrument Sans. Open the PNG and check it.
- [ ] **Step 2: Alt text:** `Song Hop logo and name`.
- [ ] **Step 3: Run `npm run build`.** Expected: the route list shows `/opengraph-image.png`, and the page HTML has `og:image`.
- [ ] **Step 4: Commit** `feat(app): add the link preview image`.

### Task 5: README

**Files:**
- Modify: `README.md` (new section "Install Song Hop and share to it" before "Get the Spotify keys")

- [ ] **Step 1: Write the section.** Android: open the site in Chrome, menu, "Install app" (or "Add to Home screen"); then Share in a music app shows Song Hop. iPhone: open the site in Safari, Share, "Add to Home Screen"; then make the Shortcut: new Shortcut, turn on "Show in Share Sheet", accept URLs and Text, action "URL Encode" on the Shortcut Input, action "Open URLs" with `https://YOUR-SONG-HOP-ADDRESS/?text=` followed by the encoded text. Note that short `spotify.link` links are not supported yet.
- [ ] **Step 2: Commit** `docs(readme): describe install and share`.

### After all tasks

- [ ] Run `npm test` and `npm run build`. Expected: both pass.
- [ ] Tell the user what to test on a real phone: install, share from each of the three apps, and whether Spotify sends `spotify.link` links.
