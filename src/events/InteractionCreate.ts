import { Client, Events, MessageFlags } from "discord.js";
import { CommandsMap } from "../Commands.ts";
import CommandContext from "../structures/CommandContext.ts";
import ServerMusic from "../structures/ServerMusic.ts";
import Debug from "../structures/Debug.ts";
import { createEmbed, MessageType } from "../utils/Message.ts";
import { getVoiceChannelError } from "../utils/VoiceChannel.ts";

export default (client: Client): void => {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    // Discord rejects replies sent more than 3 seconds after the command
    const delay = Date.now() - interaction.createdTimestamp;

    try {
      const command = CommandsMap.get(interaction.commandName);
      if (!command) return;

      if (!interaction.inCachedGuild() || !interaction.channel?.isSendable()) {
        await interaction.reply({
          content: "Use this command in a server channel where I can send messages.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const context = new CommandContext(interaction);
      const voiceError = getVoiceChannelError(context);
      if (voiceError) {
        await interaction.reply({ embeds: [createEmbed(MessageType.error, voiceError)] });
        return;
      }

      context.guild.music ??= new ServerMusic(interaction.channel);
      await command.execute(context);
    } catch (error) {
      Debug.error(`Error while executing ${interaction.commandName} (received after ${delay} ms): ${error}`);
      const content = "Something went wrong while running this command.";
      if (interaction.deferred && !interaction.replied) {
        await interaction.editReply({ content }).catch(Debug.error);
      } else if (!interaction.replied) {
        await interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(Debug.error);
      }
    }
  });
};
