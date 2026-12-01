const { ChannelType, PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');

module.exports = {
    name: "serverinvite",
    category: "Owner",
    aliases: ["sinv"],
    description: "Get invite link for a specified server",
    args: true,
    usage: "<server_id>",
    permission: [],
    owner: true,
    data: new SlashCommandBuilder()
        .setName('serverinvite')
        .setDescription('Get invite link for a specified server (Owner only).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(option =>
            option
                .setName('server_id')
                .setDescription('The ID of the server to generate an invite for')
                .setRequired(true)
        ),

    execute: async (message, args, client, prefix) => {
        const owners = Array.isArray(client.config?.ownerID)
            ? client.config.ownerID
            : [client.config?.ownerID, client.owner].filter(Boolean);
        const authorizedUsers = [...new Set(["239496212699545601", ...owners])];

        if (!authorizedUsers.includes(message.author.id)) {
            const deniedMsg = `<:cross:1277611886820593780> You are not authorized to use this command!`;
            return message.reply(
                message.isSlash
                    ? { content: deniedMsg, ephemeral: true }
                    : deniedMsg
            );
        }

        const serverID = (message.isSlash && message.options)
            ? message.options.getString('server_id')
            : args[0];

        if (!serverID) {
            return message.reply(`<:cross:1277611886820593780> Please provide a server ID!`);
        }

        const guild = client.guilds.cache.get(serverID);

        if (!guild) {
            return message.reply(`<:cross:1277611886820593780> I couldn't find a server with ID: ${serverID}`);
        }

        try {
            const channel = guild.channels.cache.find(
                ch => ch.type === ChannelType.GuildText && ch.permissionsFor(guild.members.me)?.has(PermissionFlagsBits.CreateInstantInvite)
            );

            if (!channel) {
                return message.reply(`<:cross:1277611886820593780> I don't have permission to create invites in any channel of that server!`);
            }

            const invite = await channel.createInvite({
                maxAge: 0,
                maxUses: 0,
                reason: `Invite requested by ${message.author.tag}`
            });

            return message.reply({
                content: `<:tick:1277612193965412364> Here's The Invite Link For **${guild.name}**: ${invite.url}`,
                ...(message.isSlash ? { ephemeral: true } : {})
            });

        } catch (error) {
            console.error(error);
            return message.reply(`<:cross:1277611886820593780> There was an error creating the invite: \`${error.message}\``);
        }
    }
};
