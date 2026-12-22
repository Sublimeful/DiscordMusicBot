# DiscordMusicBot

A Discord music bot with slash commands for YouTube search, YouTube links, queue management, and YouTube radio mode.

## Docker

Create a `.env` file with `TOKEN` and `CLIENTID` from the Discord Developer Portal, then run:

```sh
docker build -t discordmusicbot .
docker run --detach --name discordmusicbot --env-file .env --init --restart unless-stopped discordmusicbot
docker logs -f discordmusicbot
```

The image includes yt-dlp. To update it, run `docker build --pull --no-cache -t discordmusicbot .`, stop and remove the existing container with `docker stop discordmusicbot` and `docker rm discordmusicbot`, then run the `docker run` command again.

## Run directly

1. Install Node.js 22.12 or later. The project installs FFmpeg for audio transcoding.
2. Install [yt-dlp](https://github.com/yt-dlp/yt-dlp/wiki/Installation) 2026.12.12 or later and make sure `yt-dlp` is on your `PATH`. If you install it with pip, pipx, or uv, install `yt-dlp[default]`, because YouTube cookies need its extra components. YouTube changes often, so update yt-dlp first if playback stops working.
3. Create a `.env` file with `TOKEN` and `CLIENTID` from the Discord Developer Portal. If YouTube asks the bot to sign in, set `YTCOOKIES` there to the `Cookie` header from a signed-in YouTube session.
4. Run `npm ci` and then `npm start`.

Join a voice channel and run `/play` with a song name or artist to play the top YouTube result. Try `/play query:lofi`. You can also paste a YouTube video or playlist link. YouTube mixes are endless, so the bot adds their first 50 songs. Use `/queue` to browse the current queue.

Run `npm run typecheck` to check the TypeScript code.
