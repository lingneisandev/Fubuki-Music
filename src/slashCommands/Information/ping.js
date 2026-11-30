const { SlashCommandBuilder } = require('discord.js');
const { v2Message } = require('../../utils/v2');

module.exports = {
  name: 'message',
  aliases: ['msg'],
  category: 'Information',
  description: 'Repeat your message',
  args: true,
  usage: '<text>',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  data: new SlashCommandBuilder()
    .setName('message')
    .setDescription('Repeat your message')
    .addStringOption((option) =>
      option
        .setName('response')
        .setDescription('The text you want the bot to repeat')
        .setRequired(true)
    ),

  execute: async (message, args, client) => {
    const text = args.join(' ');
    if (!text) return;

    await message.channel.send({
      ...v2Message({
        color: client.ankushcolor,
        description: text,
      }),
      allowedMentions: { parse: [] },
    });
  },
};
