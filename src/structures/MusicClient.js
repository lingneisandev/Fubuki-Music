const { Client, GatewayIntentBits, Partials, Collection, SlashCommandBuilder } = require("discord.js");
const { Kazagumo, Plugins } = require("kazagumo");
const { readdirSync, existsSync } = require("fs");
const shoukakuOptions = require("../utils/options");
const { Connectors } = require("shoukaku");
const Deezer = require("kazagumo-deezer");
const Spotify = require("kazagumo-spotify");
const Canvas = require('./Canvas')
const Dokdo = require('dokdo');
const PlayerExtends = require('./FilterExtend');
const Intents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildInvites,
  GatewayIntentBits.GuildVoiceStates,
  GatewayIntentBits.GuildWebhooks,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.DirectMessages,
  GatewayIntentBits.GuildMessageReactions,
];

class MusicBot extends Client {
  constructor() {
    super({
      shards: "auto",
      allowedMentions: {
        parse: ["users"],
        repliedUser: false
      },
      intents: [Intents],
      partials: [
        Partials.Message,
        Partials.Channel,
        Partials.GuildMember,
        Partials.User,
        Partials.Reaction,
      ],
      ws: {
        large_threshold: 50,
        version: 10,
      },
      rest: {
        retries: 3,
        authPrefix: "Bot",
        api: "https://discord.com/api",
        cdn: "https://cdn.discordapp.com/",
        version: "10",
        rejectOnRateLimit: null,
      },
    });
    this.commands = new Collection();
    this.slashCommands = new Collection();
    this.config = require("../config.js");
    this.owner = this.config.ownerID;
    this.prefix = this.config.prefix;
    this.ankushcolor = this.config.ankushcolor;
    this.cooldowns = new Collection();
    this.aliases = new Collection();
    this.logger = require("../base/logger.js");
    this.emoji = require("../base/emoji.json");
    if (!this.token) this.token = this.config.token;
    this.manager
    this.canvas = new Canvas();
    this.dokdo = new Dokdo(this, {
			aliases: ['jsk'],
			prefix: '!!',
			owners: ["239496212699545601",

  "", "", ""],
		});
  }

  _loadPlayer() {
    this.manager = new Kazagumo({
      extends: { player: PlayerExtends },
      plugins: [
        new Plugins.PlayerMoved(this),
        new Deezer({
          playlistLimit: 30,
        }),
        new Spotify({
          clientId: this.config.SpotifyID,
          clientSecret: this.config.SpotifySecret,
          playlistPageLimit: 50,
          albumPageLimit: 10,
          searchLimit: 10,
          searchMarket: 'PK',
        }),
        new Plugins.PlayerMoved(this),
      ],
      defaultSearchEngine: "youtube",
      send: (guildId, payload) => {
        const guild = this.guilds.cache.get(guildId);
        if (guild) guild.shard.send(payload);
      }
    }, new Connectors.DiscordJS(this), this.config.nodes, shoukakuOptions);
    return this.Kazagumo;
  }


  _loadClientEvents() {
    readdirSync("./src/events/Client").forEach(file => {
      const event = require(`../events/Client/${file}`);
      let eventName = file.split(".")[0];
      this.logger.log(`Loading Events Client ${eventName}`, "event");
      this.on(event.name, (...args) => event.run(this, ...args));

    });
  };
  /**
   * Node Manager Events 
   */
  _loadNodeEvents() {
    readdirSync("./src/events/Node").forEach(file => {
      const event = require(`../events/Node/${file}`);
      let eventName = file.split(".")[0];
      this.logger.log(`Loading Events Lavalink  ${eventName}`, "event");
      this.manager.shoukaku.on(event.name, (...args) => event.run(this, ...args));
    });
  };
  /**
   * Player Manager Events
   */
  _loadPlayerEvents() {
    readdirSync("./src/events/Players").forEach(file => {
      const event = require(`../events/Players/${file}`);
      let eventName = file.split(".")[0];
      this.logger.log(`Loading Events Players ${eventName}`, "event");
      this.manager.on(event.name, (...args) => event.run(this, ...args));
    });
  };
  /**
   * Import all commands
   */
  _loadCommands() {
    this._hybridSlashData = [];
    readdirSync("./src/commands").forEach(dir => {
      const commandFiles = readdirSync(`./src/commands/${dir}/`).filter(f => f.endsWith('.js'));
      for (const file of commandFiles) {
        const command = require(`../commands/${dir}/${file}`);
        this.logger.log(`[ • ] Message Command Loaded: ${command.category} - ${command.name}`, "cmd");
        this.commands.set(command.name, command);

        // Mendukung SlashCommandBuilder (command.data) maupun properti command biasa (command.slash)
        if (command.data) {
          const json = typeof command.data.toJSON === 'function' ? command.data.toJSON() : command.data;
          this.slashCommands.set(json.name, command);
          this._hybridSlashData.push(json);
          this.logger.log(`[ / ] Hybrid Builder Command Loaded: ${json.name}`, "cmd");
        } else if (command.slash) {
          const json = new SlashCommandBuilder()
            .setName(command.name)
            .setDescription(command.description || `Run ${command.name} command`)
            .toJSON();
          if (Array.isArray(command.options)) json.options = command.options;
          this.slashCommands.set(command.name, command);
          this._hybridSlashData.push(json);
          this.logger.log(`[ / ] Hybrid Command Loaded: ${command.name}`, "cmd");
        }
      }
    });
  };
  /**
   * SlashCommands (Folder slashCommands lama + Hybrid dari folder commands)
   */
  _loadSlashCommands() {
    const data = [...(this._hybridSlashData || [])];
    if (existsSync("./src/slashCommands")) {
      readdirSync("./src/slashCommands").forEach((dir) => {
        const slashCommandFile = readdirSync(`./src/slashCommands/${dir}/`).filter((files) => files.endsWith(".js"));

        for (const file of slashCommandFile) {
          const slashCommand = require(`../slashCommands/${dir}/${file}`);

          if (slashCommand.data) {
            const json = typeof slashCommand.data.toJSON === 'function' ? slashCommand.data.toJSON() : slashCommand.data;
            if (!this.slashCommands.has(json.name)) {
              this.slashCommands.set(json.name, slashCommand);
              this.logger.log(`[ / ] Slash Builder Loaded: ${json.name}`, "cmd");
              data.push(json);
            }
            continue;
          }

          if (!slashCommand.name) return console.error(`slashCommandNameError: ${file.split(".")[0]} application command name is required.`);

          if (!slashCommand.description) return console.error(`slashCommandDescriptionError: ${file.split(".")[0]} application command description is required.`);

          if (!this.slashCommands.has(slashCommand.name)) {
            this.slashCommands.set(slashCommand.name, slashCommand);
            this.logger.log(`[ / ] Slash Command Loaded: ${slashCommand.name}`, "cmd");
            data.push(slashCommand);
          }
        }
      });
    }
    this.on("ready", async () => {
      await this.application.commands.set(data).then(() => this.logger.log(`Successfully Loaded All Slash Commands`, "cmd")).catch((e) => console.log(e));
    });
  }
  connect() {
    return super.login(this.token);
  };
};

module.exports = MusicBot;
			
