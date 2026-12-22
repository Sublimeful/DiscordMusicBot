import { StreamType } from "@discordjs/voice";
import type { Readable } from "node:stream";
import { openYouTubeAudio, type YouTubeEntry } from "../utils/ytdlp.ts";

export abstract class Song {
  public abstract get title(): string | undefined;

  public abstract get url(): string;

  public abstract get id(): string;

  public abstract getStream(): Promise<{ stream: Readable; type: StreamType }>;
}

export class YTSong extends Song {
  public get title() {
    return this.info.title;
  }

  public get url() {
    return `https://www.youtube.com/watch?v=${this.id}`;
  }

  public get id() {
    return this.info.id;
  }

  public constructor(private readonly info: YouTubeEntry) {
    super();
  }

  public async getStream() {
    return { stream: await openYouTubeAudio(this.url), type: StreamType.Arbitrary };
  }
}
