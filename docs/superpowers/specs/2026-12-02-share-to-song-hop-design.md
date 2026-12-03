# Share to Song Hop: design

Date: 2026-12-02

## Intent

Now a user must copy a link in a music app, open Song Hop and paste the link.

With this change, a user can install Song Hop on the home screen of the phone. Then the user taps Share in Spotify, Apple Music or YouTube Music and selects Song Hop. Song Hop opens and finds the song or album immediately.

The user also wants the Song Hop icon in all the places where an app or a site can show an icon.

## Goals

- A user can install Song Hop on the home screen of an Android phone and of an iPhone.
- On Android, Song Hop shows in the Share menu of the music apps after installation.
- On iPhone, Song Hop shows in the Share menu through an Apple Shortcut. The README tells the user how to make the Shortcut.
- When Song Hop opens with a shared item, it starts the search without more steps.
- The icon shows on the home screen (Android and iPhone), in the browser tab, in the header and in link previews.

## Non-goals

- No offline use. Song Hop needs the internet to find songs.
- No service worker.
- No Shortcut file in the repository. Apple Shortcut files must be made on an Apple device.

## Anti-goals

- A reload of the page after a shared search must not start the same search again.
- A shared item that has no supported link must show the usual "Link not supported" message. It must not fail silently.

## Constraints

- iPhone Safari does not support the Web Share Target API. Only Android browsers (Chrome, Edge, Samsung Internet) do.
- Current Android Chrome can install a site without a service worker.
- The rules in `CLAUDE.md` apply: minimum code, surgical changes, small commits.

## Approaches

1. **Manifest with a GET share target, and an Apple Shortcut for iPhone (selected).** The manifest sends the shared title, text and link to the home page as address parameters. The page reads them. The iPhone Shortcut opens the same address. One code path serves both phones.
2. **Manifest with a POST share target.** This needs a service worker or a server route to receive the data. Song Hop receives only links, so GET is enough. Not selected.
3. **A native app.** Much more work, and app store accounts. Not selected.

## Design

1. **Manifest (`app/manifest.ts`).** Name "Song Hop", `display: standalone`, dark theme color, icons, and `share_target` with `action: "/"`, `method: "GET"` and the parameters `title`, `text` and `url`.
2. **Icons.** PNG icons at 192 and 512 pixels, and a 512 pixel maskable icon with the mark inside the safe zone. All come from the same mark as `app/icon.svg`.
3. **Link preview.** A static `app/opengraph-image.png` (1200 by 630 pixels) with the icon, "Song Hop" and one line of text.
4. **Page.** On the first load, the page reads `url`, `text` and `title` from the address. A tested function finds the first `http` or `https` link in them. The page puts the link in the field, starts the search and removes the parameters from the address with `history.replaceState`.
5. **README.** A section that tells how to install Song Hop on Android and on iPhone, and how to make the iPhone Shortcut.

## Known risk

Spotify can share short links (`spotify.link/...`). The app does not accept them now. Test this first. If Spotify sends short links, add support in a separate step.

## Calls made by the builder

- The theme color is the dark surface color of the app.
- The page removes the shared parameters after it reads them.
- The site address in the iPhone steps is a placeholder until the user gives the real address.
