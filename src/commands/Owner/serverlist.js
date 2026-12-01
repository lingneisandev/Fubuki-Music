const { StringSelectMenuBuilder, ActionRowBuilder, PermissionFlagsBits, SlashCommandBuilder } = require("discord.js");
const load = require('lodash');
const { v2Message } = require('../../utils/v2');

module.exports = {
    name: "serverlist",
    category: "Owner",
    aliases: ["slist"],
    description: "Displays a paginated list of all servers the bot is in.",
    args: false,
    usage: "",
    permission: [],
    owner: true,
    data: new SlashCommandBuilder()
        .setName('serverlist')
        .setDescription('Displays a paginated list of all servers the bot is in (Owner only).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    execute: async (message, args, client, prefix) => {
        const botClient = client || message.client;
        const owners = Array.isArray(botClient.config?.ownerID)
            ? botClient.config.ownerID
            : [botClient.config?.ownerID, botClient.owner].filter(Boolean);

        if (owners.length > 0 && !owners.includes(message.author.id)) {
            return message.reply(
                message.isSlash
                    ? { content: "You don't have permission to use this command.", ephemeral: true }
                    : "You don't have permission to use this command."
            );
        }

        const serverlist = botClient.guilds.cache.map(
            (guild) => `**\`\`\`Server Name: "${guild.name}"\nGuild ID: "${guild.id}"\nMember Count: "${guild.memberCount}"\`\`\`**`
        );
        const mapping = load.chunk(serverlist, 10);
        const pages = mapping.map((s) => s.join("\n"));
        let page = 0;

        if (botClient.guilds.cache.size <= 10) {
            return await message.reply(v2Message({
                color: botClient.ankushcolor,
                title: `${botClient.user.username} Server List [${botClient.guilds.cache.size}]`,
                description: pages[page] || 'No servers found.',
                footer: `Page ${page + 1}/${Math.max(pages.length, 1)}`,
            }));
        } else {
            const totalPages = pages.length;
            const pageOptions = [];
            for (let i = 0; i < Math.min(totalPages, 25); i++) {
                pageOptions.push({ label: `Page ${i + 1}`, description: `Jump to page ${i + 1}`, value: i.toString() });
            }
            
            const pageDropdown = new StringSelectMenuBuilder()
                .setCustomId('server_list_page_select')
                .setPlaceholder(`Jump to page (1-${Math.min(totalPages, 25)})`)
                .addOptions(pageOptions);
            
            let groupDropdown = null;
            if (totalPages > 25) {
                const jumpGroups = Math.ceil(totalPages / 25);
                const groupOptions = [];
                for (let i = 0; i < jumpGroups; i++) {
                    const groupStart = i * 25 + 1;
                    const groupEnd = Math.min((i + 1) * 25, totalPages);
                    groupOptions.push({ label: `Group ${i + 1}`, description: `Pages ${groupStart}-${groupEnd}`, value: i.toString() });
                }
                groupDropdown = new StringSelectMenuBuilder()
                    .setCustomId('server_list_group_select')
                    .setPlaceholder(`Select page group (total: ${jumpGroups} groups)`)
                    .addOptions(groupOptions);
            }

            const controlDropdown = new StringSelectMenuBuilder()
                .setCustomId('server_list_control')
                .setPlaceholder('Control Menu')
                .addOptions([{ label: "Close Menu", description: "Close the server list navigation", value: "close" }]);

            const components = [new ActionRowBuilder().addComponents([pageDropdown])];
            if (groupDropdown) components.push(new ActionRowBuilder().addComponents([groupDropdown]));
            components.push(new ActionRowBuilder().addComponents([controlDropdown]));

            const msg = await message.reply(v2Message({
                color: botClient.ankushcolor,
                title: `${botClient.user.username} Server List [${botClient.guilds.cache.size}]`,
                description: pages[page],
                footer: `Page ${page + 1}/${pages.length}`,
                actionRows: components,
            }));

            const collector = msg.createMessageComponentCollector({
                filter: (i) => {
                    if (i.user.id === message.author.id) return true;
                    i.reply({ ephemeral: true, content: `Only **${message.author.tag}** can use this menu.` });
                    return false;
                },
                time: 60000 * 5,
                idle: 60000 * 2
            });

            collector.on("collect", async (interaction) => {
                await interaction.deferUpdate().catch(() => {});
                let currentGroup = Math.floor(page / 25);

                if (interaction.customId === "server_list_page_select") {
                    page = parseInt(interaction.values[0]);
                } else if (interaction.customId === "server_list_group_select") {
                    page = parseInt(interaction.values[0]) * 25;
                } else if (interaction.customId === "server_list_control") {
                    if (interaction.values[0] === "close") {
                        collector.stop();
                        return;
                    }
                }

                const newGroup = Math.floor(page / 25);
                if (newGroup !== currentGroup) {
                    const newStartPage = newGroup * 25;
                    const newEndPage = Math.min(newStartPage + 25, totalPages);
                    const newPageOptions = [];
                    for (let i = newStartPage; i < newEndPage; i++) {
                        newPageOptions.push({ label: `Page ${i + 1}`, description: `Jump to page ${i + 1}`, value: i.toString() });
                    }
                    pageDropdown.setOptions(newPageOptions);
                    pageDropdown.setPlaceholder(`Jump to page (${newStartPage + 1}-${newEndPage})`);
                }

                const newComponents = [new ActionRowBuilder().addComponents([pageDropdown])];
                if (groupDropdown) newComponents.push(new ActionRowBuilder().addComponents([groupDropdown]));
                newComponents.push(new ActionRowBuilder().addComponents([controlDropdown]));

                await msg.edit(v2Message({
                    color: botClient.ankushcolor,
                    title: `${botClient.user.username} Server List [${botClient.guilds.cache.size}]`,
                    description: pages[page],
                    footer: `Page ${page + 1}/${pages.length}`,
                    actionRows: newComponents,
                }));
            });

            collector.on("end", async () => {
                await msg.edit({ components: [] }).catch(() => {});
            });
        }
    }
};                                       
