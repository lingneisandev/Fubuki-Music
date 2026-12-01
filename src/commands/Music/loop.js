const { SlashCommandBuilder } = require('discord.js');
const { v2Message } = require('../../utils/v2');

module.exports = {
    name: 'loop',
    category: 'Music',
    aliases: ['repeat'],
    description: 'Toggle music loop',
    args: false,
    usage: 'loop <track|queue|off>',
    userPrams: [],
    cooldown: 5,
    botPrams: ['EmbedLinks'],
    owner: false,
    player: true,
    inVoiceChannel: true,
    sameVoiceChannel: true,
    data: new SlashCommandBuilder()
        .setName('loop')
        .setDescription('Toggle music loop')
        .addStringOption(option =>
            option
                .setName('mode')
                .setDescription('Select loop mode')
                .setRequired(true)
                .addChoices(
                    { name: 'Track', value: 'track' },
                    { name: 'Queue', value: 'queue' },
                    { name: 'Off', value: 'off' }
                )
        ),

    execute: async (message, args, client, prefix) => {
        const player = client.manager.players.get(message.guild.id);

        if (!player || !player.queue.current) {
            return message.reply(v2Message({
                color: client.ankushcolor,
                description: `No song/s currently playing within this guild.`,
                thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
            }));
        }

        const modeInput = (message.isSlash && message.options)
            ? message.options.getString('mode')
            : args[0]?.toLowerCase();

        if (!modeInput) {
            return message.reply(v2Message({
                color: client.ankushcolor,
                description: `Please specify a loop mode!\nAvailable modes: \`track\`, \`queue\`, \`off\``,
                thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
            }));
        }

        let desc;
        if (['q', 'queue', 'all'].includes(modeInput)) {
            await player.setLoop('queue');
            desc = `🔄 Loop mode set to: **Queue**`;
        } else if (['track', 't', 'song', 'current'].includes(modeInput)) {
            await player.setLoop('track');
            desc = `🔂 Loop mode set to: **Track**`;
        } else if (['off', 'c', 'clear', 'reset'].includes(modeInput)) {
            await player.setLoop('none');
            desc = `⭕ Loop mode: **Disabled**`;
        } else {
            desc = `Invalid loop mode! Available modes: \`track\`, \`queue\`, \`off\``;
        }

        return message.reply(v2Message({
            color: client.ankushcolor,
            description: desc,
            thumbnailUrl: message.author.displayAvatarURL({ dynamic: true }),
        }));
    }
};
