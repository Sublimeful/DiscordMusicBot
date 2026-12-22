import { StreamType } from "@discordjs/voice";
import { Readable } from "node:stream";
import { Song } from "./Song.ts";

const api = "https://api.audius.co/v1";

interface AudiusTrack {
  id: string;
  title: string;
  permalink: string;
  is_streamable: boolean;
  access?: { stream?: boolean };
  stream_conditions: unknown;
}

export default class AudiusSong extends Song {
  public constructor(private readonly track: AudiusTrack) {
    super();
  }

  public get id() {
    return this.track.id;
  }

  public get title() {
    return this.track.title;
  }

  public get url() {
    return `https://audius.co${this.track.permalink}`;
  }

  public async getStream() {
    const controller = new AbortController();
    // Limit the time to open the stream. The response body stays open for playback.
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const url = `${api}/tracks/${encodeURIComponent(this.id)}/stream`;
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new Error(`Audius stream returned HTTP ${response.status}`);
      }

      return { stream: Readable.fromWeb(response.body), type: StreamType.Arbitrary };
    } finally {
      clearTimeout(timeout);
    }
  }

  public static async search(query: string): Promise<AudiusSong[]> {
    const url = new URL(`${api}/tracks/search`);
    url.searchParams.set("query", query);
    url.searchParams.set("limit", "10");

    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Audius search returned HTTP ${response.status}`);
    }
    const { data } = (await response.json()) as { data: AudiusTrack[] };
    const track = data.find((track) =>
      track.is_streamable &&
      track.access?.stream === true &&
      track.stream_conditions === null,
    );
    return track ? [new AudiusSong(track)] : [];
  }
}
