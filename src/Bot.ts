import "dotenv/config";
import { Client, GatewayIntentBits, REST, Routes } from "discord.js";
import { Commands } from "./Commands.ts";
import InteractionCreate from "./events/InteractionCreate.ts";
import Ready from "./events/Ready.ts";
import VoiceStateUpdate from "./events/VoiceStateUpdate.ts";
import { getCookieStatus } from "./utils/ytdlp.ts";

const token = process.env.TOKEN;
const clientId = process.env.CLIENTID;
if (!token || !clientId) {
  throw new Error("Set TOKEN and CLIENTID before starting the bot.");
}

console.log(getCookieStatus());

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

const rest = new REST().setToken(token);

InteractionCreate(client);
VoiceStateUpdate(client);
Ready(client);

await rest.put(Routes.applicationCommands(clientId), {
  body: Commands.map((command) => command.data.toJSON()),
});
await client.login(token);
