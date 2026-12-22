import { Client, Events } from "discord.js";

export default (client: Client): void => {
  client.once(Events.ClientReady, (readyClient) => {
    console.log(`${readyClient.user.username} is online`);
  });
};
