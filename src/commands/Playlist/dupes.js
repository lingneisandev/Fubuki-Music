const { SlashCommandBuilder } = require('discord.js');
const { UserPlaylist, PlaylistSong } = require('../../models/playlistDB');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pl-dupes')
    .setDescription('Find and remove duplicate tracks in a playlist')
    .addStringOption(option =>
      option.setName('playlist')
        .setDescription('The name of the playlist')
        .setRequired(true)
    )
    .addBooleanOption(option =>
      option.setName('remove')
        .setDescription('Remove duplicate tracks from the playlist')
        .setRequired(false)
    ),
  name: 'pl-dupes',
  aliases: ['pldupes', 'dupes'],
  category: 'Playlist',
  description: 'Find and remove duplicate tracks in a playlist',
  args: true,
  usage: '<playlist name> [remove]',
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
    const shouldRemove = isSlash
      ? (message.options.getBoolean('remove') ?? false)
      : args[1]?.toLowerCase() === 'remove';

    if (!playlistName) {
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> Please specify a playlist name!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }

    try {
      const playlist = await UserPlaylist.findOne({ userId: author.id, playlistName });
      if (!playlist) {
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> You don't have a playlist named **${playlistName}**!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      }

      const songs = await PlaylistSong.find({ playlistId: playlist._id }).sort({ _id: 1 });
      if (songs.length === 0) {
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> Your playlist **${playlistName}** is empty!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      }

      // Find duplicates
      const seen = new Map();
      const duplicates = [];

      for (const song of songs) {
        if (seen.has(song.trackURL)) {
          duplicates.push(song);
        } else {
          seen.set(song.trackURL, song);
        }
      }

      if (duplicates.length === 0) {
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_tick:1250674883080224768> No duplicate tracks found in **${playlistName}**!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      }

      if (shouldRemove) {
        const dupeIds = duplicates.map(d => d._id);
        await PlaylistSong.deleteMany({ _id: { $in: dupeIds } });
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_tick:1250674883080224768> Removed **${duplicates.length}** duplicate track(s) from **${playlistName}**!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      } else {
        const dupeList = duplicates.slice(0, 10).map((song, index) => {
          return `**${index + 1}.** ${song.trackTitle}`;
        }).join('\n');

        const activePrefix = isSlash ? '/' : (prefix || '/');

        return message.reply(v2Message({
          color: client.ankushcolor,
          title: `Duplicates in ${playlistName}`,
          description: `Found **${duplicates.length}** duplicate track(s):\n\n${dupeList}${duplicates.length > 10 ? `\n...and ${duplicates.length - 10} more` : ''}`,
          footer: `Use "${activePrefix}pl-dupes ${playlistName} remove" to remove them`,
          thumbnailUrl: author.displayAvatarURL({ dynamic: true }),
        }));
      }
    } catch (error) {
      console.error('Error checking for duplicates:', error);
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> An error occurred while checking for duplicates!`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client, '/');
  },
};
