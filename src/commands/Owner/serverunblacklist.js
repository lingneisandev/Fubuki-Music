const { PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const blacklistedServerService = require('../../services/blacklistedServerService');
const { v2Message } = require('../../utils/v2');

module.exports = {
    name: "serverunblacklist",
    aliases: ["subl"],
    category: "Owner",
    description: "Removes a server from the blacklist.",
    args: true,
    usage: "<serverID>",
    owner: false,
    data: new SlashCommandBuilder()
        .setName('serverunblacklist')
        .setDescription('Removes a server from the blacklist.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(option =>
            option
                .setName('server_id')
                .setDescription('The ID of the server to remove from the blacklist')
                .setRequired(true)
        ),

    execute: async (message, args, client, prefix) => {
        const authorizedUsers = ["829008198232178699", "239496212699545601"];
        if (!authorizedUsers.includes(message.author.id)) {
            return message.reply(
                message.isSlash
                    ? { content: "You don't have permission to use this command.", ephemeral: true }
                    : "You don't have permission to use this command."
            );
        }
        
        const serverId = (message.isSlash && message.options)
            ? message.options.getString('server_id')
            : args[0];

        if (!serverId) {
            return message.reply("Please provide a valid server ID to unblacklist.");
        }
        
        try {
            const isBlacklisted = await blacklistedServerService.isBlacklisted(serverId);
            if (!isBlacklisted) {
                return message.reply(`Server ID ${serverId} is not blacklisted.`);
            }
            
            const success = await blacklistedServerService.removeFromBlacklist(serverId);
            if (!success) {
                return message.reply("An error occurred while removing the server from the blacklist.");
            }
            
            return message.reply(v2Message({
                color: '#00ff00',
                title: 'Server Unblacklisted',
                description: `Server ID ${serverId} has been removed from the blacklist.`,
                fields: [{ name: 'Server ID', value: serverId }],
                footer: `Unblacklisted by ${message.author.username}`,
            }));
        } catch (error) {
            console.error("Error in serverunblacklist command:", error);
            return message.reply("An error occurred while processing the command.");
        }
    }
};
