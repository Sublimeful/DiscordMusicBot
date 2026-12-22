import { Song, YTSong } from "../../../structures/Song.ts";
import { getYouTubeInfo } from "../../ytdlp.ts";

export async function getRelatedSongs(
  song: Song,
  videoIdFilterList: Set<string> = new Set(),
  limit: number = 1,
  randomness: number = 1,
): Promise<Song[]> {
  // YouTube Music's radio playlist for this song
  const url = `https://music.youtube.com/watch?v=${song.id}&list=RDAMVM${song.id}`;
  const { entries = [] } = await getYouTubeInfo(url, 50);
  const related = entries.filter((entry) => !videoIdFilterList.has(entry.id));

  // Shuffling the related songs
  // Randomness determines the upper bounds of our shuffling
  for (let i = Math.min(randomness, related.length) - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [related[i], related[j]] = [related[j], related[i]];
  }

  return related.slice(0, limit).map((entry) => new YTSong(entry));
}
