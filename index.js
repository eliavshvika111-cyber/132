const express = require("express");
const app = express();
app.get("/", (req, res) => res.send("Bot is alive!"));
app.listen(3000);

const { 
    Client, 
    GatewayIntentBits, 
    REST, 
    Routes, 
    SlashCommandBuilder 
} = require("discord.js");

const { DisTube } = require("distube");
const { YtDlpPlugin } = require("@distube/yt-dlp");

// ENV
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

// Create client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages
    ]
});

// Create DisTube player
const distube = new DisTube(client, {
    leaveOnStop: false,
    leaveOnEmpty: true,
    plugins: [
        new YtDlpPlugin()
    ]
});

// Slash Commands
const commands = [
    new SlashCommandBuilder()
        .setName("play")
        .setDescription("נגן שיר")
        .addStringOption(o =>
            o.setName("song")
             .setDescription("שם שיר או לינק")
             .setRequired(true)
        ),
    new SlashCommandBuilder()
        .setName("skip")
        .setDescription("דלג על שיר"),
    new SlashCommandBuilder()
        .setName("stop")
        .setDescription("עצור נגן"),
    new SlashCommandBuilder()
        .setName("queue")
        .setDescription("הראה תור שירים")
].map(cmd => cmd.toJSON());

// Register Commands
const rest = new REST({ version: "10" }).setToken(TOKEN);
rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands })
    .then(() => console.log("Commands Loaded"))
    .catch(console.error);

// Events
client.on("ready", () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// Interaction Handler
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.commandName;

    if (command === "play") {
        const song = interaction.options.getString("song");
        const vc = interaction.member.voice.channel;

        if (!vc) return interaction.reply("❌ אתה חייב להיות בחדר קול.");

        await interaction.reply("🎵 מחפש ומנגן...");

        distube.play(vc, song, {
            textChannel: interaction.channel,
            member: interaction.member
        });
    }

    if (command === "skip") {
        const queue = distube.getQueue(interaction);
        if (!queue) return interaction.reply("❌ אין תור.");

        queue.skip();
        interaction.reply("⏭️ מדלג לשיר הבא.");
    }

    if (command === "stop") {
        const queue = distube.getQueue(interaction);
        if (!queue) return interaction.reply("❌ אין מה לעצור.");

        queue.stop();
        interaction.reply("🛑 הנגן נעצר.");
    }

    if (command === "queue") {
        const queue = distube.getQueue(interaction);
        if (!queue) return interaction.reply("📭 התור ריק.");

        interaction.reply(
            "🎶 **תור:**\n" +
            queue.songs.map((s, i) => `${i+1}. ${s.name}`).join("\n")
        );
    }
});

// Login
client.login(TOKEN);
