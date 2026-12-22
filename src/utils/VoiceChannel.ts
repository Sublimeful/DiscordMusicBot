import { joinVoiceChannel } from "@discordjs/voice";
import { Guild, PermissionFlagsBits, VoiceBasedChannel } from "discord.js";
import CommandContext from "../structures/CommandContext.ts";

export function getVoiceChannelError(context: CommandContext): string | undefined {
  const voiceChannel = context.voiceChannel;
  if (!voiceChannel) return "You are not in a voice channel.";

  const bot = context.guild.members.me;
  const botChannelId =
    context.guild.music?.connection?.joinConfig.channelId ?? bot?.voice.channelId;

  if (botChannelId && voiceChannel.id !== botChannelId) {
    return "You are not in the same voice channel as the bot.";
  }
  if (voiceChannel.id === bot?.voice.channelId) return;

  if (!voiceChannel.joinable) return "I cannot join that voice channel.";
  if (bot && !voiceChannel.permissionsFor(bot).has(PermissionFlagsBits.Speak)) {
    return "I do not have permission to speak in that voice channel.";
  }
}

export function joinVC(guild: Guild, voiceChannel: VoiceBasedChannel) {
  return joinVoiceChannel({
    adapterCreator: guild.voiceAdapterCreator,
    channelId: voiceChannel.id,
    guildId: guild.id,
    selfDeaf: true,
  });
}
