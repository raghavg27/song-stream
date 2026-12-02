# Album links: design

Date: 2026-12-02

## Intent

Now the app accepts only song links. A user pastes a song link from Spotify, Apple Music or YouTube Music, and the app shows the same song on the other two services.

With this change, the app also accepts album links. A user pastes an album link from one service, and the app shows the same album on the other two services. The purpose is the same as for songs: a user can share an album with a person who uses a different service.

## Goals

- The app accepts album links from Spotify, Apple Music and YouTube Music.
- For each other service, the app shows one of these three results:
  - **Exact match**: the same edition of the album.
  - **Other edition**: a different edition of the same album (for example, the Deluxe edition when the source is the standard edition).
  - **Search**: no match. The link opens a search on that service.
- Song links continue to operate as before.

## Non-goals

- The app does not show the list of songs on the album.
- The app does not accept playlist links, artist links or podcast links.
- The app does not show album art. (The song result does not show art either.)

## Anti-goals

- The app must not show an album by a different artist, a tribute album or a "best of" album as a match. A wrong link with a solid button is worse than a search link.
- A failure on one service must not stop the results from the other services. (This rule is the same as for songs.)

## Constraints

- No paid accounts. Apple Music uses the free iTunes search. YouTube Music uses the same requests as its website.
- The current Spotify keys (Client ID and Client Secret) are the only keys.
- The rules in `CLAUDE.md` apply: minimum code, surgical changes, small commits.

## Facts from the services (checked on 2026-12-02)

- **Spotify.** `GET /albums/{id}` gives the name, the artists, `total_tracks`, the UPC (`external_ids.upc`) and the link. `GET /search?type=album` gives the name, the artists, `total_tracks` and the link, but no UPC. (From the Spotify documentation. This was not tested, because the keys are not available in this session. Test it first during the work.)
- **Apple Music.** `lookup?id={albumId}` gives `collectionName`, `artistName`, `trackCount` and `collectionViewUrl`. `lookup?upc={upc}` can return more than one album. One UPC returned four editions. `search?entity=album` returns albums. The song count can be different from the Spotify song count for the same edition (19 on Apple and 17 on Spotify for one edition).
- **YouTube Music.**
  - An album link has one of two forms: `music.youtube.com/browse/MPREb_...` or `music.youtube.com/playlist?list=OLAK5uy_...`. Only playlist IDs that start with `OLAK5uy_` are albums.
  - The `browse` request with an `MPREb_` ID returns the album header: the title, the artist (`straplineTextOne`) and the text "17 songs • 47 minutes" (`secondSubtitle`).
  - The `browse` request with `VL` + an `OLAK5uy_` ID returns a page that contains the `MPREb_` ID of the album. A second `browse` request then gets the header.
  - The `search` request with the albums-only filter returns items with the title, the text "Album • Artist • Year" and the `MPREb_` ID. The search items do not give a song count.

## Approaches

1. **Add albums to the current search (selected).** The link reader also reads album links and marks each link as a song or an album. Each service file gets two new functions: one to read an album and one to find an album. The current `/api/convert` route handles both kinds. A new match function compares albums. The page shows the same result card with an "Album" label.
   *Trade-off:* this is the most new code. But each part follows the pattern of the song code, and each part is easy to test.
2. **A separate route for albums.** The same new functions as approach 1, but in a new route. The page selects the route from the link.
   *Trade-off:* the song route does not change. But the link check, the search links and the error handling are copied two times.
3. **Find the album through its first song.** Read the first song of the album, find that song with the current song code, then link to the album of that song.
   *Trade-off:* this reuses the most code. But the first song often is also on singles, "best of" albums and soundtracks. The app can then link to the wrong album and not know it.

The user selected approach 1. Approach 3 works against the anti-goal above.

## Decisions by the user

- When the same edition is not available, the app links to the nearest other edition and labels it "Other edition". (The user selected this over the strict choice, which shows a search link.)
- Approach 1.

## Design

### Link reader (`lib/match.ts`)

`parseLink` returns a new field `kind: "song" | "album"`.

| Service | Album link | Result |
| --- | --- | --- |
| Spotify | `open.spotify.com/album/{id}` (also with `/intl-xx/`) | `{ service: "spotify", kind: "album", id }` |
| Apple Music | `music.apple.com/{cc}/album/{name}/{id}` with no `i` parameter | `{ service: "apple", kind: "album", id, country }` |
| YouTube Music | `music.youtube.com/browse/MPREb_...` | `{ service: "youtube", kind: "album", id: "MPREb_..." }` |
| YouTube Music | `music.youtube.com/playlist?list=OLAK5uy_...` or `youtube.com/playlist?list=OLAK5uy_...` | `{ service: "youtube", kind: "album", id: "OLAK5uy_..." }` |

An Apple album link that has an `i` parameter is a song link, as now. Other playlist links are not accepted.

### Album type (`lib/match.ts`)

```ts
type Album = { title: string; artist: string; trackCount?: number; upc?: string; url: string };
```

### Album match (`lib/match.ts`)

A new function `pickAlbum(source, candidates)` returns `{ album, sameEdition }` or nothing.

1. The **full title** is the title after the basic clean-up (lower case, no accents, no punctuation). It keeps the edition words.
2. The **core title** is the title without the text in brackets and without a dash suffix that names an edition (Deluxe, Edition, Remaster, Remastered, Expanded, Anniversary, Mix, Version, Live).
3. A candidate is acceptable only when its core title is the same as the source core title and the artist matches. (The artist check is the same as for songs.) This rejects tribute albums and albums by "Various Artists".
4. A candidate with the same full title is the **same edition**. Other acceptable candidates are **other editions**.
5. The function prefers the same edition. Among equal candidates, it prefers the song count that is nearest to the source song count. When a song count is not known, the function does not use it.

### Service files

- `lib/spotify.ts`: `getSpotifyAlbum(id)` and `findSpotifyAlbum(source)`. The find function uses `search?type=album&limit=10` with the title and the first artist.
- `lib/apple.ts`: `getAppleAlbum(id, country)` and `findAppleAlbum(source, country)`. The find function first tries `lookup?upc=` when the source has a UPC. Then it searches with `entity=album`. All results go through `pickAlbum`. The link has `uo=` removed, as for songs.
- `lib/youtube.ts`: `getYoutubeAlbum(id)` and `findYoutubeAlbum(source)`. For an `OLAK5uy_` ID, the get function first gets the `MPREb_` ID. The find function uses `search` with the albums-only filter. It reads the artist from the second part of "Album • Artist • Year". The album link is `https://music.youtube.com/browse/{MPREb_id}`.

### Route (`app/api/convert/route.ts`)

- When `kind` is `"album"`, the route reads the source album and finds the album on the other two services. The three searches run at the same time, because YouTube does not use the Spotify UPC.
- The response adds `kind`. Each link keeps `url` and `exact`, and adds `otherEdition: true` when the match is an other edition.
- The search links use the album title and the first artist. They use the same search addresses as for songs.
- The error message for a bad link changes to: "Paste a song or album link from Spotify, Apple Music or YouTube Music."
- Song links follow the current code with no change.

### Page (`app/page.tsx`)

- The card label shows "{Service} album" for an album and "{Service} link" for a song, as now.
- A solid button shows "Other edition" in place of "Exact match" when `otherEdition` is true.
- Text changes: the placeholder becomes "Paste song or album link...", the line under the headline mentions albums, and the empty box text becomes "Paste a link. The result shows here."

### Tests (`lib/match.test.ts`)

- `parseLink`: each album link form in the table above, and `kind: "song"` on the current song cases.
- `parseLink`: the current test that rejects album links changes. It now rejects a normal YouTube playlist and a Spotify playlist.
- `pickAlbum`: same edition preferred over Deluxe; Deluxe accepted when it is the only one; tribute album and "Various Artists" rejected; nearest song count wins a tie.

### README

Add album links to the first paragraph and add a short section on how the app finds an album. Follow ASD-STE100.

## Calls made by the designer (the user can change these)

- The result card is the same as for songs, with an "Album" label. No song list and no art.
- Two titles with the same full title count as the same edition, even when the song counts are different.
- "Remastered" and "Remastered 2009" count as different editions, so the second one shows "Other edition". This label is a little strict, but it does not give a wrong album.
- The headline "One song link. Every player." does not change.

## Left to the builder

- The exact text of the line under the headline.
- The exact albums-only filter value for the YouTube Music search. (The value `EgWKAQIYAWoKEAkQAxAEEAkQBQ%3D%3D` worked in the check.)
- How to share the clean-up code between `pickBest` and `pickAlbum`.
