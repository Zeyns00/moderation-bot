require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Events } = require('discord.js');
const { joinVoiceChannel } = require('@discordjs/voice');
const fs = require('fs');
const path = require('path');

const token = process.env.TOKEN;
const guildId = process.env.GUILD_ID;
const afkChannelId = process.env.AFK_CHANNEL_ID;

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildVoiceStates,
    ]
});

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');

if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        } else {
            console.log(`[UYARI] ${filePath} konumundaki komutta gerekli "data" veya "execute" özelliği eksik.`);
        }
    }
} else {
    console.error("[HATA] 'commands' klasörü bulunamadı! Lütfen botun ana dizininde bu klasörün olduğundan emin olun.");
}

client.once(Events.ClientReady, async () => {
    console.log(`Logged in as ${client.user.tag}!`);

    if (!guildId || !afkChannelId) {
        console.log("GUILD_ID or AFK_CHANNEL_ID is not set in environment variables. Skipping auto-join.");
        return;
    }

    try {
        const guild = await client.guilds.fetch(guildId);
        const channel = await guild.channels.fetch(afkChannelId);

        if (channel.isVoiceBased()) {
            joinVoiceChannel({
                channelId: channel.id,
                guildId: guild.id,
                adapterCreator: guild.voiceAdapterCreator,
            });
            console.log(`Successfully joined AFK channel: ${channel.name}`);
        } else {
            console.log('The specified AFK channel is not a voice channel.');
        }
    } catch (error) {
        console.error('Failed to join AFK channel:', error);
    }
});

client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
        } else {
            await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
        }
    }
});

client.login(token);
