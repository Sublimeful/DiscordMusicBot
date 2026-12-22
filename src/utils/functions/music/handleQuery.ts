import CommandContext from "../../../structures/CommandContext.ts";
import Debug from "../../../structures/Debug.ts";
import { getSongsFromQuery } from "./getSongsFromQuery.ts";
import { MessageType, createEmbed } from "../../Message.ts";
import { getVoiceChannelError, joinVC } from "../../VoiceChannel.ts";

export default async function handleQuery(
  context: CommandContext,
  query: string,
) {
  const { guild, interaction } = context;
  const music = guild.music!;

  await interaction.deferReply();
  const result = await getSongsFromQuery(query);
  if ("error" in result) {
    return interaction.editReply({
      embeds: [createEmbed(MessageType.error, result.error)],
    });
  }
  const { songs, source } = result;
  if (songs.length === 0) {
    return interaction.editReply({
      embeds: [createEmbed(MessageType.error, `No playable songs found on ${source}.`)],
    });
  }

  const voiceError = getVoiceChannelError(context);
  if (voiceError) {
    return interaction.editReply({
      embeds: [createEmbed(MessageType.error, voiceError)],
    });
  }

  const voiceChannel = context.voiceChannel!;
  music.connection ??= joinVC(guild, voiceChannel).on("error", Debug.error);

  const firstAddedIndex = music.songs.length;
  music.enqueue(songs);
  if (music.currentIndex === -1) music.jumpSong(firstAddedIndex);

  const embed = createEmbed(MessageType.info, `Added ${songs.length} from ${source}`);
  if (songs.length === 1) embed.setDescription(songs[0].title ?? songs[0].url);
  return interaction.editReply({ embeds: [embed] });
}
