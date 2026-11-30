const { SlashCommandBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const { v2Message } = require('../../utils/v2');

module.exports = {
  // === PENGATURAN HAK AKSES (Ubah true / false sesuai kebutuhan) ===
  ownerOnly: false, // true = Hanya Owner Bot (config.ownerID) yang bisa pakai
  adminOnly: true,  // true = Hanya Administrator server (dan Owner Bot) yang bisa pakai

  data: new SlashCommandBuilder()
    .setName('message')
    .setDescription('Send a message to a specific channel')
    .addStringOption((option) =>
      option
        .setName('response')
        .setDescription('The text you want the bot to send')
        .setRequired(true)
    )
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Target channel (defaults to current channel)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false)
    ),

  run: async (client, interaction) => {
    const isOwner = Array.isArray(client.config.ownerID)
      ? client.config.ownerID.includes(interaction.user.id)
      : client.config.ownerID === interaction.user.id;

    // 1. Cek Owner Bot Only
    if (module.exports.ownerOnly && !isOwner) {
      return interaction.reply(
        v2Message({
          color: '#ff0000',
          title: 'Access Denied',
          description: 'This command can only be used by the **Bot Owner**.',
          ephemeral: true,
        })
      );
    }

    // 2. Cek Admin Only (Owner Bot tetap otomatis lolos)
    if (module.exports.adminOnly && !isOwner) {
      const isAdmin = interaction.member?.permissions?.has(PermissionsBitField.Flags.Administrator);
      if (!isAdmin) {
        return interaction.reply(
          v2Message({
            color: '#ff0000',
            title: 'Insufficient Permissions',
            description: 'You need **Administrator** permission to use this command.',
            ephemeral: true,
          })
        );
      }
    }

    const text = interaction.options.getString('response');
    const targetChannel = interaction.options.getChannel('channel') || interaction.channel;

    // Cek izin bot di channel tujuan
    const botPermissions = targetChannel.permissionsFor(interaction.guild.members.me);
    if (!botPermissions?.has([PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages])) {
      return interaction.reply(
        v2Message({
          color: '#ff0000',
          title: 'Missing Permissions',
          description: `I don't have permission to send messages in ${targetChannel}.`,
          ephemeral: true,
        })
      );
    }

    // Kirim teks polos ke channel tujuan
    await targetChannel.send({
      content: text,
      allowedMentions: { parse: [] },
    });

    // Kirim kartu konfirmasi
    await interaction.reply(
      v2Message({
        color: '#2ecc71',
        title: '✅ Message sent',
        description: `Your message was sent in ${targetChannel}.`,
        ephemeral: true,
      })
    );
  },
};
