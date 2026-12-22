import "discord.js";
import type ServerMusic from "../structures/ServerMusic.ts";

declare module "discord.js" {
  export interface Guild {
    music?: ServerMusic;
  }
}
