const { SlashCommandBuilder } = require('discord.js');
const { v2Message } = require("../../utils/v2");

module.exports = {
  name: 'volume',
  aliases: ['vol', 'v'],
  category: 'Music',
  description: 'Adjusts the volume of the player.',
  args: false,
  usage: '<1-100>',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Adjusts the volume of the player.')
    .addIntegerOption(option =>
      option
        .setName('level')
        .setDescription('Volume level (1-100). Leave empty to check current volume')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(100)
    ),

  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      return message.reply(v2Message({
        color: client.ankushcolor,
        description: 'No song/s currently playing within this guild.',
        thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
      }));
    }

    const rawVolume = (message.isSlash && message.options)
      ? message.options.getInteger('level')
      : (args[0] !== undefined ? Number(args[0]) : null);

    if (rawVolume === null || rawVolume === undefined) {
      return message.reply(v2Message({
        color: client.ankushcolor,
        description: `The current volume is **${player.volume}%**.`,
        thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
      }));
    }

    if (isNaN(rawVolume) || rawVolume < 1 || rawVolume > 100) {
      return message.reply(v2Message({
        color: client.ankushcolor,
        description: 'Please provide a number between 1 and 100.',
        thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
      }));
    }

    await player.setVolume(rawVolume);

    return message.reply(v2Message({
      color: client.ankushcolor,
      description: `Volume set to **${rawVolume}%**.`,
      thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
    }));
  },
};
