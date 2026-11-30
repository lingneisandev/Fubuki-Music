const { SlashCommandBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const { v2Message } = require('../../utils/v2');

module.exports = {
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

    // 1. Kirim teks polos murni ke channel tujuan (sama seperti Sapphire)
    await targetChannel.send({
      content: text,
      allowedMentions: { parse: [] },
    });

    // 2. Kirim kartu konfirmasi "Message sent" (ephemeral agar rapi, atau hapus ephemeral: true jika ingin terlihat semua orang)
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
