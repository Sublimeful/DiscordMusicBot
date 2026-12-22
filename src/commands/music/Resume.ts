import { SlashCommandBuilder } from "discord.js";
import CommandContext from "../../structures/CommandContext.ts";
import { MessageType, createEmbed } from "../../utils/Message.ts";

export default {
  data: new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Resumes current playback"),
  execute(context: CommandContext) {
    context.guild.music!.resume();
    const embed = createEmbed(MessageType.info, `Player has been resumed!`);
    return context.interaction.reply({ embeds: [embed] });
  },
};
