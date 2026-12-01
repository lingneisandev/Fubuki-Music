const { PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const { v2Message } = require('../../utils/v2');

module.exports = {
    name: "serverleave",
    category: "Owner",
    aliases: ["sleft", "sleave"],
    description: "Forces the bot to leave a specified server.",
    args: false,
    usage: "<server_id>",
    permission: [],
    owner: true,
    data: new SlashCommandBuilder()
        .setName('serverleave')
        .setDescription('Forces the bot to leave a specified server (Owner only).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(option =>
            option
                .setName('server_id')
                .setDescription('The ID of the server to leave')
                .setRequired(true)
        ),

    execute: async (message, args, client, prefix) => {
        const owners = Array.isArray(client.config?.ownerID)
            ? client.config.ownerID
            : [client.config?.ownerID, client.owner].filter(Boolean);

        if (owners.length > 0 && !owners.includes(message.author.id)) {
            return message.reply(
                message.isSlash
                    ? { content: "You don't have permission to use this command.", ephemeral: true }
                    : "You don't have permission to use this command."
            );
        }

        const id = (message.isSlash && message.options)
            ? message.options.getString('server_id')
            : args[0];

        if (!id) {
            return message.reply(`You didn't provide the server ID.`);
        }

        const guild = await client.guilds.fetch(id).catch(() => null);
        if (!guild) {
            return message.reply(`You didn't provide a valid server ID.`);
        }

        const guildName = guild.name;
        await guild.leave();

        return message.reply(v2Message({
            color: client.ankushcolor,
            description: `**Successfully left ${guildName} (ID:** \`${id}\`**)**`
        }));
    }
};
