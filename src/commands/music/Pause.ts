import { SlashCommandBuilder } from "discord.js";
import CommandContext from "../../structures/CommandContext.ts";
import { MessageType, createEmbed } from "../../utils/Message.ts";

export default {
  data: new SlashCommandBuilder()
    .setName("pause")
    .setDescription("Pauses current playback"),
  execute(context: CommandContext) {
    context.guild.music!.pause();
    const embed = createEmbed(MessageType.info, `Player has been paused!`);
    return context.interaction.reply({ embeds: [embed] });
  },
};
