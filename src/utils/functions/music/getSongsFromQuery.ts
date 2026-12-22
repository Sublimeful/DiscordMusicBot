import { playlist_info, validate, video_basic_info } from "play-dl";
import AudiusSong from "../../../structures/AudiusSong.ts";
import Debug from "../../../structures/Debug.ts";
import { Song, YTSong } from "../../../structures/Song.ts";
import { getYouTubeErrorMessage } from "./getYouTubeErrorMessage.ts";

type SearchResult =
  | { songs: Song[]; source: "Audius" | "YouTube" }
  | { error: string };

export async function getSongsFromQuery(query: string): Promise<SearchResult> {
  const input = query.trim();
  const isLink = /^https?:\/\//i.test(input);
  // Accept YouTube links copied without a scheme as well.
  const isYouTube = /^(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube\.com|youtu\.be)\//i.test(input);

  if (!isLink && !isYouTube) {
    try {
      const songs = input ? await AudiusSong.search(input) : [];
      return { songs, source: "Audius" };
    } catch (error) {
      Debug.error(error);
      return { error: "I couldn't search Audius right now. Try again in a moment." };
    }
  }

  if (!isYouTube) {
    return { error: "Enter a song or artist to search Audius, or paste a YouTube link." };
  }

  try {
    const url = isLink ? input : `https://${input}`;
    switch (await validate(url)) {
      case "yt_video": {
        const info = await video_basic_info(url);
        return { songs: [new YTSong(info.video_details)], source: "YouTube" };
      }
      case "yt_playlist": {
        const playlist = await playlist_info(url, { incomplete: true });
        const videos = await playlist.all_videos();
        return { songs: videos.map((video) => new YTSong(video)), source: "YouTube" };
      }
      default:
        return { error: "That link isn't a supported YouTube video or playlist." };
    }
  } catch (error) {
    Debug.error(error);
    const message = getYouTubeErrorMessage(error) ?? "I couldn't open that YouTube link.";
    return { error: message };
  }
}
