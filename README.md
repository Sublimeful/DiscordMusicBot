# DiscordMusicBot

A Discord music bot with slash commands for Audius search, YouTube links, queue management, and YouTube radio mode.

## Docker Compose

Create a `.env` file with `TOKEN` and `CLIENTID` from the Discord Developer Portal, then run:

```sh
docker compose up -d --build
docker compose logs -f discord-music-bot
```

## Run directly

1. Install Node.js 22.12 or later. The project installs FFmpeg for audio transcoding.
2. Create a `.env` file with `TOKEN` and `CLIENTID` from the Discord Developer Portal. If you use YouTube cookies with the existing media provider, set `YTCOOKIES` there as well.
3. Run `npm ci` and then `npm start`.

Join a voice channel and run `/play` with a song name or artist to search the Audius catalog. Try `/play query:lofi`. YouTube video and playlist links use YouTube and may require sign-in. Use `/queue` to browse the current queue.

Run `npm run typecheck` to check the TypeScript code.
