const { PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');

module.exports = {
    name: "reload",
    category: "Owner",
    aliases: ["rd"],
    description: "Reload Command",
    args: false,
    usage: "<command>",
    permission: [],
    owner: true,
    data: new SlashCommandBuilder()
        .setName('reload')
        .setDescription('Reload a specific bot command (Owner only).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(option =>
            option
                .setName('command')
                .setDescription('Command name or alias to reload')
                .setRequired(true)
        ),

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

        const rawCommand = (message.isSlash && message.options)
            ? message.options.getString('command')
            : args[0];

        if (!rawCommand) {
            return message.reply({ content: `Please specify a command name to reload.` });
        }

        const commandName = rawCommand.toLowerCase();
        const command = botClient.commands.get(commandName)
            || botClient.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));

        if (!command) {
            return message.reply({ content: `There is no command with name or alias \`${commandName}\`, ${message.author}!` });
        }

        const commandPath = `${process.cwd()}/src/commands/${command.category}/${command.name}.js`;

        try {
            delete require.cache[require.resolve(commandPath)];
            const newCommand = require(commandPath);
            botClient.commands.set(newCommand.name, newCommand);

            if (botClient.slashCommands && newCommand.data) {
                botClient.slashCommands.set(newCommand.name, newCommand);
            }

            return message.reply({ content: `Successfully reloaded command \`${newCommand.name}\`.` });
        } catch (error) {
            console.error(error);
            return message.reply({ content: `There was an error while reloading command \`${command.name}\`:\n\`${error.message}\`` });
        }
    }
};
