const { ButtonBuilder, ActionRowBuilder, ButtonStyle, SlashCommandBuilder } = require("discord.js");
const { v2Message, COMPONENTS_V2_FLAG, container, text } = require('../../utils/v2');

module.exports = {
  name: 'invite',
  category: 'General',
  aliases: ['inv'],
  cooldown: 5,
  description: 'Get the invite link for the bot',
  args: false,
  usage: '',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: false,
  data: new SlashCommandBuilder()
    .setName('invite')
    .setDescription('Get the invite link for the bot'),

  execute: async (message, args, client, prefix) => {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel("Admin Perms")
        .setURL(`https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=37088600&scope=bot%20applications.commands`),
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel("Require Perms")
        .setURL(`https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&permissions=37080065&scope=bot`)
    );

    return message.reply(v2Message({
      color: client.ankushcolor,
      description: `Invite **${client.user.username}** to your server!`,
      actionRows: [row],
    }));
  }
};
