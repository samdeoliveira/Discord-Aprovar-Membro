import 'dotenv/config';
import { REST, Routes, SlashCommandBuilder } from 'discord.js';

// Comandos de guild (mais rápido para testar).
const commands = [
  new SlashCommandBuilder()
    .setName('setup-verify')
    .setDescription('Posta a mensagem de verificação no canal configurado'),
  new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Verifica se o bot está respondendo')
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

try {
  await rest.put(
    Routes.applicationGuildCommands(process.env.APPLICATION_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log('✅ Comandos registrados com sucesso.');
} catch (err) {
  console.error('❌ Falha ao registrar comandos:', err);
}
