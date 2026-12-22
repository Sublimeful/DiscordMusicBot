import { SlashCommandBuilder } from "discord.js";
import CommandContext from "../../structures/CommandContext.ts";
import { MessageType, createEmbed } from "../../utils/Message.ts";

export default {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Skips the current song!"),
  execute(context: CommandContext) {
    const music = context.guild.music!;
    const skippedSong = music.skipSong();

    if (skippedSong) {
      const embed = createEmbed(
        MessageType.info,
        `Skipped: ${skippedSong.title}`,
      );
      return context.interaction.reply({ embeds: [embed] });
    } else {
      const embed = createEmbed(MessageType.info, `Nothing was skipped`);
      return context.interaction.reply({ embeds: [embed] });
    }
  },
};
