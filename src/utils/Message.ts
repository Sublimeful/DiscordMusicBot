import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  ContainerBuilder,
  EmbedBuilder,
  MessageFlags,
  MessageMentionOptions,
} from "discord.js";
import Debug from "../structures/Debug.ts";

export enum MessageType {
  "info",
  "error",
}

export function createEmbed(type: MessageType, message: string): EmbedBuilder {
  switch (type) {
    case MessageType.info:
      return new EmbedBuilder().setColor("Blue").setTitle(message);
    case MessageType.error:
      return new EmbedBuilder().setColor("Red").setTitle(message);
  }
}

export async function createStringListPagination(
  interaction: ChatInputCommandInteraction<"cached">,
  stringList: string[],
  title: string,
  emptyText = "Empty",
  stringsPerPage = 5,
  initialPage = 0,
) {
  const pages: string[] = [];
  for (let index = 0; index < stringList.length; index += stringsPerPage) {
    pages.push(stringList.slice(index, index + stringsPerPage).join("\n"));
  }
  if (pages.length === 0) pages.push(emptyText);

  const allowedMentions: MessageMentionOptions = { parse: [] };
  let page = Math.min(initialPage, pages.length - 1);
  const renderPage = (disabled = false) => {
    const container = new ContainerBuilder()
      .setAccentColor(0x3498db)
      .addTextDisplayComponents((text) => text.setContent(`## ${title}`))
      .addTextDisplayComponents((text) => text.setContent(pages[page]));

    if (pages.length > 1) {
      container
        .addTextDisplayComponents((text) =>
          text.setContent(`-# Page ${page + 1} of ${pages.length}`),
        )
        .addActionRowComponents(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setStyle(ButtonStyle.Secondary)
              .setLabel("Previous")
              .setCustomId("Previous")
              .setDisabled(disabled),
            new ButtonBuilder()
              .setStyle(ButtonStyle.Secondary)
              .setLabel("Next")
              .setCustomId("Next")
              .setDisabled(disabled),
          ),
        );
    }

    return { components: [container], allowedMentions };
  };

  const response = await interaction.reply({
    ...renderPage(),
    flags: MessageFlags.IsComponentsV2,
    withResponse: true,
  });

  if (pages.length === 1) return;

  const message = response.resource?.message ?? await interaction.fetchReply();
  const collector = message.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 120_000,
  });

  collector.on("collect", async (button) => {
    if (button.user.id !== interaction.user.id) {
      await button.reply({
        content: "Only the person who opened this queue can change pages.",
        flags: MessageFlags.Ephemeral,
      }).catch(Debug.error);
      return;
    }

    const direction = button.customId === "Previous" ? -1 : 1;
    page = (page + direction + pages.length) % pages.length;
    collector.resetTimer();
    await button.update(renderPage()).catch(Debug.error);
  });

  collector.on("end", (_, reason) => {
    if (reason === "time") {
      void message.edit(renderPage(true)).catch(Debug.error);
    }
  });
}
