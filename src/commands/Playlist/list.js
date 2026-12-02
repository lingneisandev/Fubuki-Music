const { SlashCommandBuilder } = require('discord.js');
const { UserPlaylist, PlaylistSong } = require('../../models/playlistDB');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pl-list')
    .setDescription('List all playlists or songs in a playlist')
    .addStringOption(option =>
      option.setName('playlist')
        .setDescription('The name of the playlist')
        .setRequired(false)
    ),
  name: 'pl-list',
  aliases: ['pllist', 'list'],
  category: 'Playlist',
  description: 'List all playlists or songs in a playlist',
  args: false,
  usage: '[playlist name]',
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

    try {
      if (!playlistName) {
        const playlists = await UserPlaylist.find({ userId: author.id }).sort({ playlistName: 1 });

        if (playlists.length === 0) {
          return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> You don't have any playlists yet!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
        }

        const playlistItems = [];
        for (let i = 0; i < playlists.length; i++) {
          const songCount = await PlaylistSong.countDocuments({ playlistId: playlists[i]._id });
          playlistItems.push(`**${i + 1}.** ${playlists[i].playlistName} - ${songCount} song(s)`);
        }

        return message.reply(v2Message({
          color: client.ankushcolor,
          title: `${author.username}'s Playlists`,
          description: playlistItems.join('\n'),
          footer: `Total Playlists: ${playlists.length}`,
          thumbnailUrl: author.displayAvatarURL({ dynamic: true }),
        }));
      } else {
        const playlist = await UserPlaylist.findOne({ userId: author.id, playlistName });

        if (!playlist) {
          return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> You don't have a playlist named **${playlistName}**!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
        }

        const songs = await PlaylistSong.find({ playlistId: playlist._id }).sort({ _id: 1 });

        if (songs.length === 0) {
          return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> Your playlist **${playlistName}** is empty!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
        }

        const songList = songs.map((song, index) => {
          const minutes = Math.floor(song.trackDuration / 60000);
          const seconds = Math.floor((song.trackDuration % 60000) / 1000);
          const duration = `${minutes}:${seconds.toString().padStart(2, '0')}`;
          return `**${index + 1}.** [${song.trackTitle}](${song.trackURL}) - ${duration}`;
        }).join('\n');

        return message.reply(v2Message({
          color: client.ankushcolor,
          title: `${playlistName} Playlist`,
          description: songList,
          footer: `Total Songs: ${songs.length}`,
          thumbnailUrl: author.displayAvatarURL({ dynamic: true }),
        }));
      }
    } catch (error) {
      console.error('Error listing playlist:', error);
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> An error occurred while listing your playlists!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client);
  },
};
