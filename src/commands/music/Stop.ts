import { SlashCommandBuilder } from "discord.js";
import CommandContext from "../../structures/CommandContext.ts";
import { MessageType, createEmbed } from "../../utils/Message.ts";

export default {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Stops current playback"),
  execute(context: CommandContext) {
    context.guild.music!.stop();
    const embed = createEmbed(MessageType.info, `Player has been stopped!`);
    return context.interaction.reply({ embeds: [embed] });
  },
};
