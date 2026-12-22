import { Client, Events } from "discord.js";
import { MessageType } from "../utils/Message.ts";

export default (client: Client): void => {
  client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    const music = newState.guild.music;
    if (!music?.connection || newState.id !== client.user?.id) return;

    if (oldState.channelId && !newState.channelId) {
      music.destroy();
      music.announce(MessageType.info, "Disconnected from the voice channel. Queue cleared.");
    }
  });
};
