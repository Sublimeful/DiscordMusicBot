import {
  AudioPlayer,
  AudioPlayerStatus,
  NoSubscriberBehavior,
  VoiceConnection,
  VoiceConnectionStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
} from "@discordjs/voice";
import ServerQueue from "./ServerQueue.ts";
import { Song, YTSong } from "./Song.ts";
import Debug from "./Debug.ts";
import { SendableChannels } from "discord.js";
import { MessageType, createEmbed } from "../utils/Message.ts";
import { getRelatedSongs } from "../utils/functions/music/getRelatedSongs.ts";
import { getYouTubeErrorMessage } from "../utils/functions/music/getYouTubeErrorMessage.ts";

interface ServerMusicOptions {
  radio: {
    isOn: boolean;
    relatedSongsLimit: number;
    relatedSongsRandomness: number;
    suggestUniqueSongs: boolean;
  };
}

export default class ServerMusic {
  public readonly queue: ServerQueue = new ServerQueue();
  public readonly player: AudioPlayer = createAudioPlayer({
    behaviors: {
      noSubscriber: NoSubscriberBehavior.Pause,
    },
  });
  public connection: VoiceConnection | null = null;
  private pendingPlay: symbol | null = null;
  public options: ServerMusicOptions = {
    radio: {
      isOn: false,
      relatedSongsLimit: 1,
      relatedSongsRandomness: 1,
      suggestUniqueSongs: true,
    },
  };

  public get songs(): Song[] {
    return this.queue.songs;
  }

  public get currentIndex(): number {
    return this.queue.currentIndex;
  }

  public get currentSong(): Song | null {
    return this.queue.currentSong;
  }

  public enqueue(songs: Song[]) {
    this.queue.enqueue(songs);
  }

  /**
   * Removes songs in range 'from' to 'to' inclusive, if currently playing song is part
   * of removed songs, then try to play the next song after removal
   * @returns removed songs
   */
  public remove(from: number, to = from) {
    const currentSongIsRemoved =
      this.currentIndex >= from && this.currentIndex <= to;
    const removedSongs = this.queue.remove(from, to);
    // Try to play next song if the current song is part of removed songs,
    // If there is no next song, then player will enter EOF state
    if (currentSongIsRemoved) this.skipSong();
    return removedSongs;
  }

  /**
   * Clears queue, enter EOF and stops playback
   * @returns void
   */
  public clear() {
    this.queue.clear();
    this.stop();
  }

  /**
   * Gets the next song from the queue, this advances the queue's currentSong pointer
   * @returns next song in queue, null if there is none
   */
  public nextSong(): Song | null {
    return this.queue.nextSong();
  }

  /**
   * Skips current song and plays the next song
   * @returns skipped song, null if nothing was skipped
   */
  public skipSong() {
    const skippedSong = this.currentSong;
    const newSong = this.nextSong();

    if (newSong) {
      this.play(newSong);
    } else {
      this.stop();
    }

    return skippedSong;
  }

  /**
   * Stops all playback
   * @returns null
   */
  public stop() {
    this.pendingPlay = null;
    this.queue.endSession();
    this.player.stop(true);
  }

  /**
   * Immediately plays a song
   * @returns null
   */
  private async play(song: Song) {
    const connection = this.connection;
    if (!connection) return;

    const request = Symbol();
    this.pendingPlay = request;
    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 15_000);
    } catch (error) {
      if (this.pendingPlay === request) {
        Debug.error(error);
        this.destroy();
        this.announce(MessageType.error, "I couldn't connect to the voice channel.");
      }
      return;
    }

    if (this.pendingPlay !== request) return;

    try {
      const { stream, type } = await song.getStream();
      if (this.pendingPlay !== request) {
        stream.destroy();
        return;
      }

      try {
        const resource = createAudioResource(stream, { inputType: type, metadata: song });
        connection.subscribe(this.player);
        this.player.play(resource);
      } catch (error) {
        stream.destroy();
        throw error;
      }
    } catch (error) {
      if (this.pendingPlay === request) {
        Debug.error(error);
        const providerError = song instanceof YTSong ? getYouTubeErrorMessage(error) : undefined;
        const message = providerError ?? `Couldn't open the audio stream for ${song.title ?? song.url}.`;
        this.announce(MessageType.error, message);
        this.skipSong();
      }
    } finally {
      if (this.pendingPlay === request) this.pendingPlay = null;
    }
  }

  public pause() {
    this.player.pause();
  }

  public resume() {
    this.player.unpause();
  }

  /**
   * Sets the queue's current index to n or length of the queue, whichever is lower,
   * and plays the songs at that index
   * @param n the index to set the index to
   * @returns void
   **/
  public jumpSong(n: number) {
    const newSong = this.queue.jumpSong(n);

    if (newSong) {
      this.play(newSong);
    }
  }

  public destroy() {
    const connection = this.connection;
    this.connection = null;
    this.clear();
    if (connection && connection.state.status !== VoiceConnectionStatus.Destroyed) {
      connection.destroy();
    }
  }

  public announce(type: MessageType, message: string) {
    void this.textChannel.send({ embeds: [createEmbed(type, message)] }).catch(Debug.error);
  }

  public constructor(public readonly textChannel: SendableChannels) {
    this.player.on("stateChange", (oldState, newState) => {
      if (
        newState.status === AudioPlayerStatus.Playing &&
        (oldState.status === AudioPlayerStatus.Idle ||
          oldState.status === AudioPlayerStatus.Buffering ||
          oldState.resource !== newState.resource)
      ) {
        const newSong = this.currentSong;
        if (!newSong || newState.resource.metadata !== newSong) return;
        const connection = this.connection;
        this.announce(MessageType.info, `Playing: ${newSong.title}`);

        // If radio mode is on, then add related songs to queue
        if (this.options.radio.isOn && newSong instanceof YTSong) {
          const filterList: Set<string> = new Set();
          if (this.options.radio.suggestUniqueSongs) {
            for (const song of this.songs) {
              filterList.add(song.id);
            }
          }
          getRelatedSongs(
            newSong,
            filterList,
            this.options.radio.relatedSongsLimit,
            this.options.radio.relatedSongsRandomness,
          ).then((songs) => {
            if (
              this.connection !== connection ||
              this.currentSong !== newSong ||
              !this.options.radio.isOn ||
              songs.length === 0
            ) return;
            this.enqueue(songs);
            this.announce(MessageType.info, `Added: ${songs.length} related songs`);
          }).catch(Debug.error);
        }
      } else if (newState.status === AudioPlayerStatus.Idle && !this.pendingPlay) {
        if (this.currentIndex !== -1) {
          // If the state of the music player is EOF, then
          // autoskip should not move on to the first song
          this.skipSong();
        } else if (this.queue.length > 0) {
          // This message should not print when the user executes the Clear command
          this.announce(MessageType.info, "Now at tail of queue");
        }
      }
    });
    this.player.on("error", (error) => {
      Debug.error(error);
      this.announce(MessageType.error, "Playback failed for the current track.");
    });
  }
}
