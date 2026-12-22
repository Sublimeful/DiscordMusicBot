import Debug from "../../../structures/Debug.ts";
import { Song, YTSong } from "../../../structures/Song.ts";
import { getYouTubeInfo, type YouTubeEntry } from "../../ytdlp.ts";
import { getYouTubeErrorMessage } from "./getYouTubeErrorMessage.ts";

type SearchResult = { songs: Song[] } | { error: string };

// Mixes are endless, so only take the start of them
const mixLimit = 50;

/**
 * Converts a link to a YouTube video or playlist link
 * @returns null if the link is not a supported YouTube link
 */
function parseYouTubeLink(link: string): { url: string; isMix: boolean } | null {
  if (!URL.canParse(link)) return null;
  const url = new URL(link);
  const [page, pathId] = url.pathname.split("/").filter(Boolean);
  const list = url.searchParams.get("list");

  let videoId: string | null | undefined;
  if (/^(?:www\.)?youtu\.be$/.test(url.hostname)) videoId = page;
  else if (page === "watch") videoId = url.searchParams.get("v");
  else if (["shorts", "live", "embed", "v"].includes(page)) videoId = pathId;
  else if (page !== "playlist") return null;

  // Private lists, such as Watch Later, can't be opened, so play only the video from those links
  if (list && (!videoId || /^(?:PL|UU|OL|RD)/.test(list))) {
    const target = new URL(`https://www.youtube.com/${videoId ? "watch" : "playlist"}`);
    if (videoId) target.searchParams.set("v", videoId);
    target.searchParams.set("list", list);
    return { url: target.href, isMix: list.startsWith("RD") };
  }
  if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null;
  return { url: `https://www.youtube.com/watch?v=${videoId}`, isMix: false };
}

function isPlayable(entry: YouTubeEntry) {
  return (
    entry.ie_key === "Youtube" &&
    entry.live_status !== "is_upcoming" &&
    entry.title !== "[Private video]" &&
    entry.title !== "[Deleted video]"
  );
}

export async function getSongsFromQuery(query: string): Promise<SearchResult> {
  const input = query.trim();
  if (!input) return { songs: [] };

  const isLink = /^https?:\/\//i.test(input);
  // Accept YouTube links copied without a scheme as well.
  const isYouTube = /^(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube\.com|youtu\.be)\//i.test(input);

  if (!isLink && !isYouTube) {
    try {
      // Get a few results in case the first one can't be played
      const { entries = [] } = await getYouTubeInfo(`ytsearch5:${input}`);
      const result = entries.find(isPlayable);
      return { songs: result ? [new YTSong(result)] : [] };
    } catch (error) {
      Debug.error(error);
      const message =
        getYouTubeErrorMessage(error) ??
        "I couldn't search YouTube right now. Try again in a moment.";
      return { error: message };
    }
  }

  if (!isYouTube) {
    return { error: "Enter a song or artist to search YouTube, or paste a YouTube link." };
  }

  const link = parseYouTubeLink(isLink ? input : `https://${input}`);
  if (!link) return { error: "That link isn't a supported YouTube video or playlist." };

  try {
    const info = await getYouTubeInfo(link.url, link.isMix ? mixLimit : undefined);
    if (!info.entries) return { songs: [new YTSong(info)] };
    return { songs: info.entries.filter(isPlayable).map((entry) => new YTSong(entry)) };
  } catch (error) {
    Debug.error(error);
    const message = getYouTubeErrorMessage(error) ?? "I couldn't open that YouTube link.";
    return { error: message };
  }
}
