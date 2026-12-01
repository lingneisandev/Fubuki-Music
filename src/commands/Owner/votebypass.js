const { PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const { addVoteBypass, removeVoteBypass, listVoteBypasses, checkVoteBypass, resetVoteBypasses } = require('../../utils/voteCheck');
const { v2Message } = require('../../utils/v2');

const AUTHORIZED_USERS = ['239496212699545601', '622786214776406017'];

module.exports = {
    name: 'votebypass',
    aliases: ['vb', 'bypass', 'vbp'],
    category: 'Owner',
    description: 'Manage global vote bypasses for users (Authorized users only)',
    usage: 'votebypass <add|remove|list|check|reset> [options]',
    permissions: [],
    owner: true,
    data: new SlashCommandBuilder()
        .setName('votebypass')
        .setDescription('Manage global vote bypasses for users (Authorized users only).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(sub =>
            sub
                .setName('add')
                .setDescription('Add a global vote bypass for a user.')
                .addUserOption(opt =>
                    opt.setName('user').setDescription('Target user').setRequired(false)
                )
                .addStringOption(opt =>
                    opt.setName('user_id').setDescription('Target user ID (if not in server)').setRequired(false)
                )
                .addStringOption(opt =>
                    opt
                        .setName('duration')
                        .setDescription('Duration of the vote bypass (default: permanent)')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Permanent', value: 'permanent' },
                            { name: '1 Hour', value: '1h' },
                            { name: '6 Hours', value: '6h' },
                            { name: '12 Hours', value: '12h' },
                            { name: '1 Day', value: '1d' },
                            { name: '3 Days', value: '3d' },
                            { name: '1 Week', value: '1w' },
                            { name: '1 Month', value: '1m' }
                        )
                )
                .addStringOption(opt =>
                    opt.setName('reason').setDescription('Reason for granting bypass').setRequired(false)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('remove')
                .setDescription('Remove a global vote bypass from a user.')
                .addUserOption(opt =>
                    opt.setName('user').setDescription('Target user').setRequired(false)
                )
                .addStringOption(opt =>
                    opt.setName('user_id').setDescription('Target user ID (if not in server)').setRequired(false)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('list')
                .setDescription('List all active global vote bypasses.')
        )
        .addSubcommand(sub =>
            sub
                .setName('check')
                .setDescription('Check global vote bypass status for a user.')
                .addUserOption(opt =>
                    opt.setName('user').setDescription('Target user').setRequired(false)
                )
                .addStringOption(opt =>
                    opt.setName('user_id').setDescription('Target user ID (if not in server)').setRequired(false)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('reset')
                .setDescription('Reset vote bypasses for a specific user or all users.')
                .addUserOption(opt =>
                    opt.setName('user').setDescription('Specific user to reset (leave empty to reset all)').setRequired(false)
                )
                .addStringOption(opt =>
                    opt.setName('user_id').setDescription('Specific user ID or "all"').setRequired(false)
                )
        ),

    async execute(message, args, client) {
        if (!AUTHORIZED_USERS.includes(message.author.id)) {
            const deniedMsg = '❌ You are not authorized to use this command.';
            return await message.reply(
                message.isSlash ? { content: deniedMsg, ephemeral: true } : deniedMsg
            );
        }

        if (!message.isSlash && args.length === 0) {
            return await sendHelpEmbed(message);
        }

        const subcommand = (message.isSlash && message.options)
            ? message.options.getSubcommand(false)
            : args[0]?.toLowerCase();

        if (!subcommand) return await sendHelpEmbed(message);

        try {
            switch (subcommand) {
                case 'add':
                    await handleAddBypass(message, args.slice(1));
                    break;
                case 'remove':
                    await handleRemoveBypass(message, args.slice(1));
                    break;
                case 'list':
                    await handleListBypasses(message, args.slice(1));
                    break;
                case 'check':
                    await handleCheckBypass(message, args.slice(1));
                    break;
                case 'reset':
                case 'clear':
                case 'resetall':
                    await handleResetBypasses(message, args.slice(1));
                    break;
                case 'help':
                    await sendHelpEmbed(message);
                    break;
                default:
                    await message.reply('❌ Invalid subcommand. Use `votebypass help` for usage information.');
            }
        } catch (error) {
            console.error('Error in votebypass command:', error);
            await message.reply(v2Message({
                color: '#FF0000',
                title: '❌ Error',
                description: 'An error occurred while processing your request.',
                fields: [{ name: 'Error Details', value: `\`\`\`${error.message}\`\`\`` }]
            }));
        }
    }
};

async function sendHelpEmbed(message) {
    await message.reply(v2Message({
        color: '#0099FF',
        title: '🔧 Global Vote Bypass Commands Help',
        description: 'Manage global vote bypasses for users',
        fields: [
            { name: '📝 Add Bypass', value: '```votebypass add <@user|userID> [duration] [reason]```\n**Duration Options:** 1h, 6h, 12h, 1d, 3d, 1w, 1m, permanent (default)\n**Example:** `votebypass add @user 1w VIP member`' },
            { name: '🗑️ Remove Bypass', value: '```votebypass remove <@user|userID>```\n**Example:** `votebypass remove @user`' },
            { name: '📋 List Bypasses', value: '```votebypass list```\n**Example:** `votebypass list`' },
            { name: '🔍 Check Bypass', value: '```votebypass check <@user|userID>```\n**Example:** `votebypass check @user`' },
            { name: '🔄 Reset Bypasses', value: '```votebypass reset [all|<@user|userID>]```\n**Example (All):** `votebypass reset all`\n**Example (User):** `votebypass reset @user`' }
        ],
        footer: 'Authorized users only • All bypasses are global',
    }));
}

function parseUser(message, userString) {
    if (!userString) return null;
    const mentionMatch = userString.match(/^<@!?(\d+)>$/);
    if (mentionMatch) return message.client.users.cache.get(mentionMatch[1]);
    if (/^\d+$/.test(userString)) return message.client.users.cache.get(userString);
    return null;
}

async function resolveTargetUser(message, fallbackArg) {
    if (message.isSlash && message.options) {
        const optionUser = message.options.getUser('user');
        if (optionUser) return optionUser;
        const rawId = message.options.getString('user_id');
        if (rawId) {
            const cleanId = rawId.replace(/[<@!>]/g, '').trim();
            if (/^\d{17,19}$/.test(cleanId)) {
                return await message.client.users.fetch(cleanId).catch(() => null);
            }
        }
        return null;
    }

    if (!fallbackArg) return null;
    const cached = parseUser(message, fallbackArg);
    if (cached) return cached;
    const cleanId = fallbackArg.replace(/[<@!>]/g, '').trim();
    if (/^\d{17,19}$/.test(cleanId)) {
        return await message.client.users.fetch(cleanId).catch(() => null);
    }
    return null;
}

function parseDuration(duration) {
    if (!duration || duration.toLowerCase() === 'permanent' || duration.toLowerCase() === 'perm') {
        return { permanent: true, expiresAt: null };
    }
    const now = new Date();
    let expiresAt;
    switch (duration.toLowerCase()) {
        case '1h': case '1hour': expiresAt = new Date(now.getTime() + 1 * 60 * 60 * 1000); break;
        case '6h': case '6hours': expiresAt = new Date(now.getTime() + 6 * 60 * 60 * 1000); break;
        case '12h': case '12hours': expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000); break;
        case '1d': case '1day': expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); break;
        case '3d': case '3days': expiresAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000); break;
        case '1w': case '1week': expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); break;
        case '1m': case '1month': expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); break;
        default: return { permanent: true, expiresAt: null };
    }
    return { permanent: false, expiresAt };
}

async function handleAddBypass(message, args) {
    if (!message.isSlash && args.length < 1) {
        return await message.reply('❌ Usage: `votebypass add <@user|userID> [duration] [reason]`');
    }

    const user = await resolveTargetUser(message, args[0]);
    if (!user) return await message.reply('❌ Please provide a valid user or User ID.');

    const duration = (message.isSlash && message.options)
        ? (message.options.getString('duration') || 'permanent')
        : (args[1] || 'permanent');
    const reason = (message.isSlash && message.options)
        ? (message.options.getString('reason') || 'No reason provided')
        : (args.slice(2).join(' ') || 'No reason provided');

    const { permanent, expiresAt } = parseDuration(duration);
    const result = await addVoteBypass(user.id, message.author.id, { guildId: null, reason, permanent, expiresAt });
    if (!result.success) {
        return await message.reply(v2Message({ color: '#FF0000', title: '❌ Failed to Add Bypass', description: result.error }));
    }

    await message.reply(v2Message({
        color: '#00FF00',
        title: '✅ Global Vote Bypass Added',
        description: `Successfully added global vote bypass for ${user.tag}`,
        fields: [
            { name: 'User', value: `${user.tag} (${user.id})` },
            { name: 'Type', value: 'Global' },
            { name: 'Duration', value: permanent ? 'Permanent' : `Until <t:${Math.floor(expiresAt.getTime() / 1000)}:f>` },
            { name: 'Reason', value: reason },
            { name: 'Added By', value: `${message.author.tag}` }
        ],
    }));
}

async function handleRemoveBypass(message, args) {
    if (!message.isSlash && args.length < 1) {
        return await message.reply('❌ Usage: `votebypass remove <@user|userID>`');
    }

    const user = await resolveTargetUser(message, args[0]);
    if (!user) return await message.reply('❌ Please provide a valid user or User ID.');

    const result = await removeVoteBypass(user.id, null);
    if (!result.success) {
        return await message.reply(v2Message({ color: '#FF0000', title: '❌ Failed to Remove Bypass', description: result.error || 'No bypass found for this user' }));
    }
    if (!result.removed) {
        return await message.reply(v2Message({ color: '#FFA500', title: '⚠️ No Bypass Found', description: `No global vote bypass found for ${user.tag}` }));
    }

    await message.reply(v2Message({
        color: '#00FF00',
        title: '✅ Global Vote Bypass Removed',
        description: `Successfully removed global vote bypass for ${user.tag}`,
        fields: [
            { name: 'User', value: `${user.tag} (${user.id})` },
            { name: 'Type', value: 'Global' },
            { name: 'Removed By', value: `${message.author.tag}` }
        ]
    }));
}

async function handleListBypasses(message, args) {
    if (message.isSlash && !message.deferred && !message.replied && message.deferReply) {
        await message.deferReply().catch(() => {});
    }

    const bypasses = await listVoteBypasses(null);
    if (bypasses.length === 0) {
        return await message.reply(v2Message({ color: '#FFA500', title: '📋 No Global Vote Bypasses', description: 'No global vote bypasses found.' }));
    }

    const itemsPerPage = 10;
    const totalPages = Math.ceil(bypasses.length / itemsPerPage);
    const currentBypasses = bypasses.slice(0, itemsPerPage);

    let desc = 'Showing all global vote bypasses\n\n';
    for (const bypass of currentBypasses) {
        const user = await message.client.users.fetch(bypass.userId).catch(() => null);
        const userName = user ? `${user.tag} (${user.id})` : `Unknown User (${bypass.userId})`;
        const duration = bypass.permanent ? 'Permanent' : `Until <t:${Math.floor(new Date(bypass.expiresAt).getTime() / 1000)}:f>`;
        const addedBy = await message.client.users.fetch(bypass.addedBy).catch(() => null);
        desc += `**${userName}**\nType: Global | Duration: ${duration}\nReason: ${bypass.reason || 'No reason'} | Added by: ${addedBy?.tag || 'Unknown'}\nAdded: <t:${Math.floor(new Date(bypass.createdAt).getTime() / 1000)}:R>\n\n`;
    }

    await message.reply(v2Message({
        color: '#0099FF',
        title: '📋 Global Vote Bypasses',
        description: desc,
        footer: `Page 1/${totalPages} • Total: ${bypasses.length} bypasses`
    }));
}

async function handleCheckBypass(message, args) {
    if (!message.isSlash && args.length < 1) {
        return await message.reply('❌ Usage: `votebypass check <@user|userID>`');
    }

    const user = await resolveTargetUser(message, args[0]);
    if (!user) return await message.reply('❌ Please provide a valid user or User ID.');

    const bypassStatus = await checkVoteBypass(user.id, message.guild?.id);

    let fields = [
        { name: 'User', value: `${user.tag} (${user.id})` },
        { name: 'Has Global Bypass', value: bypassStatus.hasBypass ? '✅ Yes' : '❌ No' }
    ];
    if (bypassStatus.hasBypass) {
        const bypass = bypassStatus.bypassData;
        fields.push(
            { name: 'Type', value: 'Global' },
            { name: 'Duration', value: bypassStatus.isPermanent ? 'Permanent' : `Until <t:${Math.floor(new Date(bypass.expiresAt).getTime() / 1000)}:f>` },
            { name: 'Reason', value: bypass.reason || 'No reason provided' }
        );
        if (bypass.addedBy) {
            const addedBy = await message.client.users.fetch(bypass.addedBy).catch(() => null);
            if (addedBy) fields.push({ name: 'Added By', value: addedBy.tag });
        }
        fields.push({ name: 'Added', value: `<t:${Math.floor(new Date(bypass.createdAt).getTime() / 1000)}:R>` });
    }
    if (bypassStatus.expired) {
        fields.push({ name: 'Note', value: '⚠️ An expired bypass was found and removed' });
    }

    await message.reply(v2Message({
        color: bypassStatus.hasBypass ? '#00FF00' : '#FF0000',
        title: '🔍 Global Vote Bypass Check',
        description: `Checking global vote bypass status for ${user.tag}`,
        fields
    }));
}

async function handleResetBypasses(message, args) {
    let targetUserId = null, userTag = null;

    if (message.isSlash && message.options) {
        const optionUser = message.options.getUser('user');
        const rawId = message.options.getString('user_id');
        if (optionUser) {
            targetUserId = optionUser.id;
            userTag = optionUser.tag;
        } else if (rawId && rawId.toLowerCase() !== 'all') {
            const cleanId = rawId.replace(/[<@!>]/g, '').trim();
            if (/^\d{17,19}$/.test(cleanId)) {
                const fetched = await message.client.users.fetch(cleanId).catch(() => null);
                targetUserId = cleanId;
                userTag = fetched ? fetched.tag : cleanId;
            } else {
                return await message.reply('❌ Invalid user provided.');
            }
        }
    } else if (args.length > 0 && args[0].toLowerCase() !== 'all') {
        let user = parseUser(message, args[0]);
        if (!user) {
            try { user = await message.client.users.fetch(args[0].replace(/[<@!>]/g, '')); } catch (e) {}
        }
        if (user) { targetUserId = user.id; userTag = user.tag; }
        else if (/^\d+$/.test(args[0])) { targetUserId = args[0]; userTag = args[0]; }
        else return await message.reply('❌ Invalid user provided.');
    }

    const result = await resetVoteBypasses(targetUserId);
    if (!result.success) {
        return await message.reply(v2Message({ color: '#FF0000', title: '❌ Failed to Reset Bypasses', description: result.error || 'An error occurred.' }));
    }

    await message.reply(v2Message({
        color: '#00FF00',
        title: '✅ Vote Bypasses Reset',
        description: targetUserId ? `Successfully reset ${result.count} vote bypass(es) for **${userTag}**.` : `Successfully reset all **${result.count}** global vote bypasses.`,
        fields: [
            { name: 'Target', value: targetUserId ? `${userTag} (${targetUserId})` : 'All Global Bypasses' },
            { name: 'Records Removed', value: `${result.count}` },
            { name: 'Reset By', value: `${message.author.tag}` }
        ],
    }));
                                        }             
