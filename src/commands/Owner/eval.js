const { PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const { inspect } = require("util");
const { v2Message } = require('../../utils/v2');

module.exports = {
  name: 'eval',
  category: 'Owner',
  aliases: ['ling'],
  cooldown: 5,
  description: 'Evaluate JavaScript code (Owner only).',
  args: false,
  usage: '<code>',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: true,
  data: new SlashCommandBuilder()
    .setName('eval')
    .setDescription('Evaluate JavaScript code (Owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(option =>
      option
        .setName('code')
        .setDescription('JavaScript code to evaluate')
        .setRequired(true)
    ),

  execute: async (message, args, client, prefix) => {
    const owners = Array.isArray(client.config?.ownerID)
      ? client.config.ownerID
      : [client.config?.ownerID, client.owner].filter(Boolean);

    if (owners.length > 0 && !owners.includes(message.author.id)) {
      return message.reply(
        message.isSlash
          ? { content: "You don't have permission to use this command.", ephemeral: true }
          : "You don't have permission to use this command."
      );
    }

    const code = (message.isSlash && message.options)
      ? message.options.getString('code')
      : args.join(" ");

    if (!code) {
      return message.reply(v2Message({
        color: client.ankushcolor,
        description: `Please provide code to eval!`
      }));
    }

    try {
      let evaled;
      try {
        evaled = await eval(code);
        evaled = inspect(evaled, { depth: 0 });
      } catch (e) {
        evaled = inspect(e, { depth: 0 });
      }

      if (typeof evaled !== "string") evaled = inspect(evaled, { depth: 0 });
      if (client.config?.token && evaled.includes(client.config.token)) {
        evaled = evaled.replaceAll(client.config.token, "[REDACTED_TOKEN]");
      }
      if (client.config?.mongourl && evaled.includes(client.config.mongourl)) {
        evaled = evaled.replaceAll(client.config.mongourl, "[REDACTED_DB_URL]");
      }

      const output = evaled.length > 3900 ? `${evaled.slice(0, 3900)}...` : evaled;

      return message.reply(v2Message({
        color: client.ankushcolor,
        description: `\`\`\`js\n${output}\n\`\`\``
      }));
    } catch (e) {
      return message.reply(v2Message({
        color: client.ankushcolor,
        description: `\`\`\`js\n${e}\n\`\`\``
      }));
    }
  },
};
