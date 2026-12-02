const { SlashCommandBuilder } = require('discord.js');
const { UserPlaylist, PlaylistSong } = require('../../models/playlistDB');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pl-add')
    .setDescription('Add a song to a playlist')
    .addStringOption(option =>
      option.setName('playlist')
        .setDescription('The name of the playlist')
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName('song')
        .setDescription('The song URL or search query')
        .setRequired(true)
    ),
  name: 'pl-add',
  aliases: ['pladd', 'add'],
  category: 'Playlist',
  description: 'Add a song to a playlist',
  args: true,
  usage: '<playlist name> <song url>',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,

  // Handler untuk Prefix / @mention
  execute: async (message, args, client, prefix) => {
    const playlistName = args[0];
    const trackURL = args.slice(1).join(' ');
    return module.exports.handleAction(message, client, playlistName, trackURL);
  },

  // Handler untuk Slash Command (/pl-add)
  slashExecute: async (interaction, client) => {
    const playlistName = interaction.options.getString('playlist');
    const trackURL = interaction.options.getString('song');
    return module.exports.handleAction(interaction, client, playlistName, trackURL);
  },

  // Logika utama terpadu
  handleAction: async (context, client, playlistName, trackURL) => {
    const isInteraction = !!context.isChatInputCommand?.() || !!context.user;
    const author = isInteraction ? context.user : context.author;
    const avatarUrl = author.displayAvatarURL({ dynamic: true });

    const reply = async (payload) => {
      if (isInteraction) {
        return context.deferred || context.replied ? context.editReply(payload) : context.reply(payload);
      }
      return context.reply(payload);
    };

    if (!playlistName) {
      return reply(v2Message({
        color: client.ankushcolor,
        description: `<:x_cross:1250674944057278535> Please specify a playlist name!`,
        thumbnailUrl: avatarUrl
      }));
    }

    if (!trackURL) {
      return reply(v2Message({
        color: client.ankushcolor,
        description: `<:x_cross:1250674944057278535> Please specify a song URL!`,
        thumbnailUrl: avatarUrl
      }));
    }

    try {
      const playlist = await UserPlaylist.findOne({ userId: author.id, playlistName });
      if (!playlist) {
        return reply(v2Message({
          color: client.ankushcolor,
          description: `<:x_cross:1250674944057278535> You don't have a playlist named **${playlistName}**!`,
          thumbnailUrl: avatarUrl
        }));
      }

      const player = client.manager.players.get(context.guild.id);
      if (!player) {
        return reply(v2Message({
          color: client.ankushcolor,
          description: `<:x_cross:1250674944057278535> No active player found in this server!`,
          thumbnailUrl: avatarUrl
        }));
      }

      let res;
      try {
        res = await player.search(trackURL, author);
        if (res.loadType === 'LOAD_FAILED') {
          return reply(v2Message({
            color: client.ankushcolor,
            description: `<:x_cross:1250674944057278535> Failed to load the track!`,
            thumbnailUrl: avatarUrl
          }));
        }
      } catch (err) {
        return reply(v2Message({
          color: client.ankushcolor,
          description: `<:x_cross:1250674944057278535> Failed to load the track!`,
          thumbnailUrl: avatarUrl
        }));
      }

      const tracks = res.tracks;
      if (!tracks.length) {
        return reply(v2Message({
          color: client.ankushcolor,
          description: `<:x_cross:1250674944057278535> No tracks found for the URL!`,
          thumbnailUrl: avatarUrl
        }));
      }

      const track = tracks[0];

      const existingTrack = await PlaylistSong.findOne({ playlistId: playlist._id, trackURL: track.uri });
      if (existingTrack) {
        return reply(v2Message({
          color: client.ankushcolor,
          description: `<:x_cross:1250674944057278535> This track is already in your playlist!`,
          thumbnailUrl: avatarUrl
        }));
      }

      await PlaylistSong.create({
        playlistId: playlist._id,
        trackURL: track.uri,
        trackTitle: track.title,
        trackDuration: track.duration,
        addedBy: author.id
      });

      return reply(v2Message({
        color: client.ankushcolor,
        description: `<:x_tick:1250674883080224768> Successfully added [${track.title}](${track.uri}) to your playlist **${playlistName}**!`,
        thumbnailUrl: avatarUrl
      }));
    } catch (error) {
      console.error('Error adding track to playlist:', error);
      return reply(v2Message({
        color: client.ankushcolor,
        description: `<:x_cross:1250674944057278535> An error occurred while adding the track to your playlist!`,
        thumbnailUrl: avatarUrl
      }));
    }
  },
};
