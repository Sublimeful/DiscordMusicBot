import { SlashCommandBuilder, SlashCommandStringOption } from "discord.js";
import CommandContext from "../../structures/CommandContext.ts";
import handleQuery from "../../utils/functions/music/handleQuery.ts";

export default {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Search YouTube for music or play a YouTube link")
    .addStringOption(
      new SlashCommandStringOption()
        .setName("query")
        .setDescription("Song name, artist, or YouTube link")
        .setRequired(true),
    ),
  execute(context: CommandContext) {
    const interaction = context.interaction;
    const query = interaction.options.getString("query", true);

    return handleQuery(context, query);
  },
};
