const { SlashCommandBuilder } = require('discord.js');
const { UserPlaylist, PlaylistSong } = require('../../models/playlistDB');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pl-delete')
    .setDescription('Delete a playlist')
    .addStringOption(option =>
      option.setName('playlist')
        .setDescription('The name of the playlist')
        .setRequired(true)
    ),
  name: 'pl-delete',
  aliases: ['pldelete', 'delete'],
  category: 'Playlist',
  description: 'Delete a playlist',
  args: true,
  usage: '<playlist name>',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    const isSlash = !!message.isChatInputCommand?.() || !!message.user;
    const author = isSlash ? message.user : message.author;
    const playlistName = isSlash ? message.options.getString('playlist') : args[0];

    if (!playlistName) {
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> Please specify a playlist name!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }

    try {
      const playlist = await UserPlaylist.findOne({ userId: author.id, playlistName });
      if (!playlist) {
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> You don't have a playlist named **${playlistName}**!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      }

      await PlaylistSong.deleteMany({ playlistId: playlist._id });
      await UserPlaylist.deleteOne({ _id: playlist._id });

      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_tick:1250674883080224768> Successfully deleted your playlist **${playlistName}**!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    } catch (error) {
      console.error('Error deleting playlist:', error);
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> An error occurred while deleting your playlist!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client);
  },
};
