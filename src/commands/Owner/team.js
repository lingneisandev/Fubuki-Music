const { ActionRowBuilder, PermissionFlagsBits, SlashCommandBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require("discord.js");
const TeamManagement = require('../../models/team');
const { v2Message } = require('../../utils/v2');

const OwnerPermission = ["239496212699545601"];
const LogConfig = { enabled: true, channelId: "1375948964393648259" };

async function sendLogMessage(client, action, executorId, targetId, targetUsername) {
  if (!LogConfig.enabled || !LogConfig.channelId) return;
  try {
    const logChannel = await client.channels.fetch(LogConfig.channelId);
    if (!logChannel) return;
    const color = action === 'add' ? '#00ff00' : '#ff0000';
    await logChannel.send(v2Message({
      color,
      title: `Team Management ${action.charAt(0).toUpperCase() + action.slice(1)} Log`,
      description: `**Action:** ${action === 'add' ? 'Added to' : 'Removed from'} Team Management\n**Target:** ${targetUsername} (<@${targetId}>)\n**Executed by:** <@${executorId}>`,
      footer: `User ID: ${targetId}`,
    }));
  } catch (error) {
    console.error(`Failed to send team log message: ${error.message}`);
  }
}

function resolveTargetId(message, args) {
  if (message.isSlash && message.options) {
    const targetUser = message.options.getUser('user');
    if (targetUser) return targetUser.id;
    const rawId = message.options.getString('user_id');
    if (rawId && /^\d{17,19}$/.test(rawId.trim())) return rawId.trim();
    return null;
  }

  if (message.mentions?.members?.first()) {
    return message.mentions.members.first().id;
  }
  if (args[1] && /^\d{17,19}$/.test(args[1])) {
    return args[1];
  }
  return null;
}

async function addUserToTeam(client, ID, addedById) {
  const existingUser = await TeamManagement.findOne({ userId: ID });
  if (existingUser) return 'already_added';
  await TeamManagement.create({ userId: ID, addedBy: addedById, addedAt: new Date() });
  return 'added';
}

async function removeUserFromTeam(client, ID) {
  const existingUser = await TeamManagement.findOne({ userId: ID });
  if (!existingUser) return 'not_found';
  await TeamManagement.deleteOne({ userId: ID });
  return 'removed';
}

async function getTeamList(client) {
  return await TeamManagement.find();
}

module.exports = {
  name: 'team',
  category: 'Owner',
  aliases: ["tm", "teammanage"],
  cooldown: 5,
  description: 'Manage team members who can add/remove NoPrefix users',
  args: false,
  usage: 'team <add/remove/list/reset> [user]',
  userPerms: [],
  botPerms: ['EmbedLinks'],
  owner: true,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  data: new SlashCommandBuilder()
    .setName('team')
    .setDescription('Manage team members who can add/remove NoPrefix users (Owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub =>
      sub
        .setName('add')
        .setDescription('Add a user to team management.')
        .addUserOption(opt =>
          opt.setName('user').setDescription('Member to add').setRequired(false)
        )
        .addStringOption(opt =>
          opt.setName('user_id').setDescription('User ID to add (if not in server)').setRequired(false)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('remove')
        .setDescription('Remove a user from team management.')
        .addUserOption(opt =>
          opt.setName('user').setDescription('Member to remove').setRequired(false)
        )
        .addStringOption(opt =>
          opt.setName('user_id').setDescription('User ID to remove (if not in server)').setRequired(false)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('list')
        .setDescription('Shows all team management members.')
    )
    .addSubcommand(sub =>
      sub
        .setName('reset')
        .setDescription('Removes all team members from the database.')
    ),

  execute: async (message, args, client, prefix) => {
    const botClient = client || message.client;
    if (!OwnerPermission.includes(message.author.id)) {
      return message.reply(
        message.isSlash
          ? { content: "You don't have permission to use this command.", ephemeral: true }
          : "You don't have permission to use this command."
      );
    }

    const subcommand = (message.isSlash && message.options)
      ? message.options.getSubcommand(false)
      : args[0]?.toLowerCase();

    const guideMsg = v2Message({
      color: '#00ff00',
      title: 'Team Management Commands',
      description: `**team add <user>**\nAdd a user to team management.\n**team remove <user>**\nRemove a user from team management.\n**team list**\nShows all team management members.\n**team reset**\nRemoves all team members from the database.`,
      thumbnailUrl: message.author.displayAvatarURL({ dynamic: true, size: 2048 }),
    });

    if (!subcommand) return message.reply(guideMsg);

    switch (subcommand) {
      case 'add': {
        const ID = resolveTargetId(message, args);
        if (!ID) return message.reply("Provide a Member or a valid User ID.");
        if (ID === message.author.id) return message.reply("You cannot add yourself to team management.");
        if (OwnerPermission.includes(ID)) return message.reply("Owners are already part of team management by default.");

        let userObject;
        try {
          userObject = await botClient.users.fetch(ID);
        } catch (error) {
          return message.reply(`Error fetching user with ID ${ID}: ${error.message}`);
        }

        const result = await addUserToTeam(botClient, ID, message.author.id);
        await sendLogMessage(botClient, 'add', message.author.id, ID, userObject.username);
        return message.reply(
          result === 'already_added'
            ? `\`${userObject.username}\` is already in team management.`
            : `Added \`${userObject.username}\` to team management.`
        );
      }

      case 'remove': {
        const ID = resolveTargetId(message, args);
        if (!ID) return message.reply("Provide a member mention or a valid User ID.");
        if (ID === message.author.id) return message.reply("You cannot remove yourself from team management.");
        if (OwnerPermission.includes(ID)) return message.reply("You cannot remove owners from team management.");

        try {
          let userObject;
          try {
            userObject = await botClient.users.fetch(ID);
          } catch (error) {
            return message.reply(`Error fetching user with ID ${ID}: ${error.message}`);
          }

          const result = await removeUserFromTeam(botClient, ID);
          await sendLogMessage(botClient, 'remove', message.author.id, ID, userObject.username);
          return message.reply(
            result === 'not_found'
              ? `\`${userObject.username}\` was not in team management.`
              : `Removed \`${userObject.username}\` from team management.`
          );
        } catch (error) {
          console.error(`Error while removing user ${ID}:`, error.message);
          return message.reply(`Could not remove user with ID \`${ID}\`. Ensure the user exists and try again.`);
        }
      }

      case 'list': {
        if (message.isSlash && !message.deferred && !message.replied && message.deferReply) {
          await message.deferReply().catch(() => {});
        }

        let listData = await getTeamList(botClient);
        if (!listData || listData.length === 0) return message.reply("No team members found.");

        const totalPages = Math.ceil(listData.length / 10);
        let currentPage = 0;

        const generateContent = async (page) => {
          const startIndex = page * 10;
          const endIndex = Math.min(startIndex + 10, listData.length);
          const currentMembers = listData.slice(startIndex, endIndex);
          const fetchUserPromises = currentMembers.map(async (entry, index) => {
            try {
              const user = await botClient.users.fetch(entry.userId);
              const addedBy = await botClient.users.fetch(entry.addedBy);
              const addedDate = new Date(entry.addedAt).toLocaleDateString();
              return `\`[${startIndex + index + 1}]\` | [${user.username}](https://discord.com/users/${entry.userId})\n└ Added by: ${addedBy.username} on ${addedDate}`;
            } catch (error) {
              return `\`[${startIndex + index + 1}]\` | ID: ${entry.userId} | User not found`;
            }
          });
          return (await Promise.all(fetchUserPromises)).join("\n\n");
        };

        const createControlDropdown = (pagesCount) => {
          const selectMenu = new StringSelectMenuBuilder()
            .setCustomId("control_menu")
            .setPlaceholder("Select an action");
          if (pagesCount > 1) {
            for (let i = 0; i < Math.min(pagesCount, 23); i++) {
              selectMenu.addOptions(
                new StringSelectMenuOptionBuilder()
                  .setLabel(`Go to Page ${i + 1}`)
                  .setValue(`page_${i}`)
                  .setDescription(`View members ${i * 10 + 1}-${Math.min((i + 1) * 10, listData.length)}`)
                  .setEmoji('📄')
              );
            }
          }
          selectMenu.addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel("Refresh List")
              .setValue("refresh")
              .setDescription("Reload the team member list")
              .setEmoji('🔄')
          );
          selectMenu.addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel("Close Menu")
              .setValue("close")
              .setDescription("Close this team management menu")
              .setEmoji('❌')
          );
          return new ActionRowBuilder().addComponents(selectMenu);
        };

        const memberList = await generateContent(currentPage);
        const controlDropdown = createControlDropdown(totalPages);

        try {
          const activeMessage = await message.reply(v2Message({
            color: '#00ff00',
            title: `Team Management Members - Page ${currentPage + 1}/${totalPages}`,
            description: memberList,
            actionRows: [controlDropdown],
          }));

          const collector = activeMessage.createMessageComponentCollector({
            filter: (i) => i.user.id === message.author.id,
            time: 300000,
            idle: 120000
          });

          collector.on("collect", async (interaction) => {
            try {
              const value = interaction.values[0];
              if (value === "close") {
                collector.stop("user");
                return;
              }
              if (value === "refresh") {
                const refreshedData = await getTeamList(botClient);
                if (!refreshedData || refreshedData.length === 0) {
                  await interaction.update({ content: "No team members found after refresh.", components: [] });
                  collector.stop("no_data");
                  return;
                }
                listData = refreshedData;
                currentPage = 0;
                const newContent = await generateContent(currentPage);
                const newTotalPages = Math.ceil(listData.length / 10);
                await interaction.update(v2Message({
                  color: '#00ff00',
                  title: `Team Management Members - Page 1/${newTotalPages}`,
                  description: newContent,
                  actionRows: [createControlDropdown(newTotalPages)]
                }));
              }
              if (value.startsWith("page_")) {
                currentPage = parseInt(value.split("_")[1]);
                const newContent = await generateContent(currentPage);
                await interaction.update(v2Message({
                  color: '#00ff00',
                  title: `Team Management Members - Page ${currentPage + 1}/${totalPages}`,
                  description: newContent,
                  actionRows: [createControlDropdown(totalPages)]
                }));
              }
            } catch (error) {
              console.error("Error handling team list interaction:", error);
              try {
                if (!interaction.replied && !interaction.deferred) {
                  await interaction.reply({ content: "An error occurred. Please try again.", ephemeral: true });
                }
              } catch (e) {}
            }
          });

          collector.on("end", async (collected, reason) => {
            try {
              if (reason === "user") await activeMessage.delete().catch(() => {});
              else await activeMessage.edit({ components: [] }).catch(() => {});
            } catch (error) {}
          });
        } catch (error) {
          return message.reply("Error displaying the team list.");
        }
        break;
      }

      case 'reset': {
        const listData = await getTeamList(botClient);
        if (!listData || listData.length === 0) return message.reply(`No team members in the database.`);
        try {
          await TeamManagement.deleteMany({});
          return message.reply(`Reset team management database. Removed ${listData.length} members.`);
        } catch (error) {
          return message.reply(`Failed to reset team database: ${error.message}`);
        }
      }

      default:
        return message.reply(guideMsg);
    }
  }
};        
