import { StreamType } from "@discordjs/voice";
import type { Readable } from "node:stream";
import type { YouTubeVideo } from "play-dl";
import { stream } from "play-dl";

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
    return this.info.url;
  }

  public get id() {
    return this.info.id || this.url;
  }

  public constructor(private readonly info: YouTubeVideo) {
    super();
  }

  public async getStream() {
    const audio = await stream(this.url);
    const sourceType: string = audio.type;
    const type = Object.values(StreamType).find((value) => value === sourceType);
    return { stream: audio.stream, type: type ?? StreamType.Arbitrary };
  }
}
