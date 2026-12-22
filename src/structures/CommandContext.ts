import { ChatInputCommandInteraction } from "discord.js";

export default class CommandContext {
  public constructor(public interaction: ChatInputCommandInteraction<"cached">) {}

  public get guild() {
    return this.interaction.guild;
  }

  public get voiceChannel() {
    return this.guild.voiceStates.cache.get(this.interaction.user.id)?.channel;
  }
}
