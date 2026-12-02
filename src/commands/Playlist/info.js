const { SlashCommandBuilder } = require('discord.js');
const { UserPlaylist, PlaylistSong } = require('../../models/playlistDB');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pl-info')
    .setDescription('Get information about a playlist')
    .addStringOption(option =>
      option.setName('playlist')
        .setDescription('The name of the playlist')
        .setRequired(true)
    ),
  name: 'pl-info',
  aliases: ['plinfo', 'info'],
  category: 'Playlist',
  description: 'Get information about a playlist',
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

      const songs = await PlaylistSong.find({ playlistId: playlist._id }).sort({ _id: 1 });

      const creationDate = new Date(playlist.createdOn * 1000).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
      });

      let desc = `**Songs:** ${songs.length}\n**Created On:** ${creationDate}`;
      let fields = [];

      if (songs.length > 0) {
        const sampleSongs = songs.slice(0, 5).map((song, index) => {
          return `**${index + 1}.** [${song.trackTitle}](${song.trackURL})`;
        }).join('\n');
        fields.push({ name: 'Sample Songs', value: sampleSongs });
      }

      const activePrefix = isSlash ? '/' : (prefix || '/');

      return message.reply(v2Message({
        color: client.ankushcolor,
        title: `${playlistName} Playlist Info`,
        description: desc,
        fields,
        footer: songs.length > 5 ? `And ${songs.length - 5} more songs. Use "${activePrefix}playlist-list ${playlistName}" to see all songs.` : undefined,
        thumbnailUrl: author.displayAvatarURL({ dynamic: true }),
      }));
    } catch (error) {
      console.error('Error getting playlist info:', error);
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> An error occurred while getting playlist info!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client, '/');
  },
};
