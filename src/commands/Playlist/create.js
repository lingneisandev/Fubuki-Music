const { SlashCommandBuilder } = require('discord.js');
const { UserPlaylist } = require('../../models/playlistDB');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pl-create')
    .setDescription("Creates the user's playlist.")
    .addStringOption(option =>
      option.setName('playlist')
        .setDescription('The name of the playlist')
        .setRequired(true)
    ),
  name: 'pl-create',
  aliases: ['plcreate', 'create'],
  category: 'Playlist',
  description: "Creates the user's playlist.",
  args: true,
  cooldown: 5,
  usage: '<playlist name>',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  vote: false,
  execute: async (message, args, client, prefix) => {
    const isSlash = !!message.isChatInputCommand?.() || !!message.user;
    const author = isSlash ? message.user : message.author;
    const Name = isSlash ? message.options.getString('playlist') : args[0];

    if (!Name) {
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> Please specify a playlist name.`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
    
    if (Name.length > 20) {
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> Playlist name can't be greater than 20 characters`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
    
    try {
      const existingPlaylist = await UserPlaylist.findOne({ userId: author.id, playlistName: Name });
      if (existingPlaylist) {
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> You already have a playlist with the name **${Name}**`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      }
      
      const userPlaylistCount = await UserPlaylist.countDocuments({ userId: author.id });
      if (userPlaylistCount >= 10) {
        return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> You can only create **10** playlists`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
      }
      
      await UserPlaylist.create({
        userName: author.tag,
        userId: author.id,
        playlistName: Name,
        createdOn: Math.round(Date.now() / 1000)
      });
      
      const successPayload = v2Message({ color: client.ankushcolor, description: `<:x_tick:1250674883080224768> Successfully created a playlist for you named **${Name}**`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) });
      return isSlash ? message.reply(successPayload) : message.channel.send(successPayload);
    } catch (error) {
      console.error('Error creating playlist:', error);
      return message.reply(v2Message({ color: client.ankushcolor, description: `<:x_cross:1250674944057278535> An error occurred while creating your playlist.`, thumbnailUrl: author.displayAvatarURL({ dynamic: true }) }));
    }
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client);
  },
};
