const { SlashCommandBuilder } = require('discord.js');
const Prefix = require('../../models/prefix');
const { v2Message } = require('../../utils/v2');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('prefix')
    .setDescription('Change the prefix for the server.')
    .addStringOption(option =>
      option.setName('prefix')
        .setDescription('The new prefix (max 3 characters)')
        .setRequired(false)
    ),
  name: 'prefix',
  category: 'Settings',
  aliases: ['pre'],
  cooldown: 5,
  description: 'Change the prefix for the server.',
  args: false,
  usage: 'prefix <prefix>',
  userPrams: ['ManageGuild'],
  botPrams: ['ManageGuild'],
  owner: false,
  execute: async (message, args, client, prefix) => {
    const isSlash = !!message.isChatInputCommand?.() || !!message.user;
    const author = isSlash ? message.user : message.author;

    let data = await Prefix.findOne({ id: message.guildId });
    const pre = isSlash
      ? (message.options.getString('prefix') || '').trim()
      : args.join(' ').trim();
    
    let currentPrefix;
    if (!data || !data.prefix) {
      currentPrefix = client.config.prefix;
    } else {
      currentPrefix = data.prefix;
    }

    if (!pre) {
      const payload = v2Message({
        color: '#2f3136',
        title: 'Current Prefix',
        description: `The current prefix for this server is \`${currentPrefix}\``,
      });
      return isSlash ? message.reply(payload) : message.channel.send(payload);
    }
    
    if (pre.length >= 4) {
      return message.reply(v2Message({
        color: '#ff0000',
        title: 'Error',
        description: 'The prefix cannot be longer than 3 characters!',
      }));
    }
    
    const emojiRegex = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/;
    if (emojiRegex.test(pre)) {
      return message.reply(v2Message({
        color: '#ff0000',
        title: 'Error',
        description: 'Emojis are not allowed in the prefix!',
      }));
    }
    
    if (data) {
      data.oldPrefix = prefix || currentPrefix;
      data.prefix = pre;
      await data.save();
    } else {
      data = await Prefix.create({
        id: message.guildId,
        prefix: pre,
        oldPrefix: currentPrefix,
      });
    }

    client.prefixes.set(message.guildId, pre);

    return message.reply(v2Message({
      color: '#00ff00',
      title: 'Prefix Updated',
      description: `Successfully updated the prefix to \`${pre}\``,
      fields: [
        { name: 'Old Prefix', value: `\`${currentPrefix}\`` },
        { name: 'New Prefix', value: `\`${pre}\`` }
      ],
      footer: `Requested by ${author.tag}`,
    }));
  },
  slashExecute: async (interaction, client) => {
    return module.exports.execute(interaction, [], client);
  },
};
