const { SlashCommandBuilder } = require('discord.js');
const axios = require('axios');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName("banner")
    .setDescription("Display user's banner")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("The user whose banner you want to view")
        .setRequired(false)
    ),
  name: "banner",
  category: "Settings",
  aliases: ["userbanner"],
  description: "Display user's banner",
  args: false,
  usage: "[user mention/ID]",
  userPerms: [],
  execute: async (message, args, client, prefix) => {
    const isSlash = !!message.isChatInputCommand?.() || !!message.user;
    const author = isSlash ? message.user : message.author;

    try {
      let user = isSlash
        ? (message.options.getUser("user") || author)
        : (message.mentions.users.first() 
          || (args[0] && await client.users.fetch(args[0]).catch(() => null)) 
          || author);

      const response = await axios.get(`https://discord.com/api/users/${user.id}`, {
        headers: { Authorization: `Bot ${client.token}` }
      });

      const { banner, banner_color } = response.data;

      if (banner) {
        const extension = banner.startsWith("a_") ? '.gif' : '.png';
        const bannerURL = `https://cdn.discordapp.com/banners/${user.id}/${banner}${extension}?size=4096`;

        return message.reply(v2Message({
          color: banner_color || client.ankushcolor,
          title: `${user.tag}'s Banner`,
          imageUrl: bannerURL,
          footer: `Requested by ${author.tag}`,
        }));
      } else {
        return message.reply(v2Message({
          color: client.ankushcolor,
          description: `**${user.username}** doesn't have a banner`,
          footer: `Requested by ${author.tag}`,
        }));
      }
    } catch (error) {
      console.error('Banner fetch error:', error);
      return message.reply({ content: "Failed to fetch banner. Please try again later." });
    }
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client);
  },
};
