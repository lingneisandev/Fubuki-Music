const { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } = require('discord.js');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('social')
    .setDescription('View our official social media channels'),

  run: async (client, interaction) => {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel('Subscribe Channel YT')
        .setURL('https://www.youtube.com/@LingNeisan'),
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel('Follow TikTok')
        .setURL('https://www.tiktok.com/@lingneisan')
    );

    await interaction.reply(
      v2Message({
        color: client.ankushcolor,
        title: '🌐 Social Media',
        description: 'Follow and subscribe to our official channels for updates and content!',
        actionRows: [row],
      })
    );
  },
};
