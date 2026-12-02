# Song Hop

Paste a song link or an album link from Spotify, Apple Music or YouTube Music. The app finds the same song or album on the other two services and shows a link to each.

## How the app finds a song

1. The app reads the title, artist and length of the song from the link.
2. The app finds the song on Spotify. A Spotify link gives the ISRC (the standard code of the recording) directly.
3. The app searches YouTube Music with the ISRC. If this search finds no match, the app searches with the title and artist.
4. The app searches Apple Music with the title and artist.
5. The app compares the title, artist and length of each result with the original song. It accepts a result only when the title is the same and the artist or the length is also the same.

If the app does not find a match on a service, it shows a link to a search page on that service.

## How the app finds an album

1. The app reads the name, artist and number of songs of the album from the link. A Spotify link also gives the UPC (the standard code of the album).
2. The app searches the other two services at the same time. It searches with the album name without edition words (for example "Deluxe" or "Remastered") and the artist.
3. If the link is from Spotify, the app searches Apple Music with the UPC first.
4. The app accepts a result only when the album name without edition words and the artist are the same.
5. The app prefers the same edition. If the same edition is not on a service, the app shows another edition and labels it "Other edition".
6. If two results are equal, the app selects the result with the nearest number of songs.

The app accepts these YouTube Music album links: `music.youtube.com/browse/MPREb_...` and `music.youtube.com/playlist?list=OLAK5uy_...`. The app does not accept other playlists.

Note: Apple Music gives ISRC codes only to apps that have a paid Apple Developer account. This app uses the free Apple search. YouTube Music has no public API. The app uses the same requests as the YouTube Music website. If YouTube changes these requests, the YouTube Music links can stop. The other links continue to operate.

## Get the Spotify keys

The app needs a free Spotify Client ID and Client Secret. Spotify lets only Premium accounts make new apps.

1. Go to https://developer.spotify.com/dashboard and log in.
2. Click **Create app**.
3. Type a name and a description. For **Redirect URI**, type `https://example.com`. The app does not use it.
4. Select **Web API**. Accept the terms and click **Save**.
5. Open **Settings**. Copy the **Client ID** and the **Client Secret**.

## Put the app on Vercel

1. Push this repository to GitHub.
2. On https://vercel.com, click **Add New** and then **Project**. Import the repository.
3. Open **Environment Variables**. Add these two variables:
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
4. Click **Deploy**.

## Run the app on your computer

1. Copy `.env.example` to `.env.local`. Write your Spotify keys in `.env.local`.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

## Run the tests

Run `npm test`. The tests need Node.js 23.6 or later.
