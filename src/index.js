import 'dotenv/config';
import {
  Client, GatewayIntentBits, Partials,
  ChannelType,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle,
  EmbedBuilder, PermissionFlagsBits, Colors
} from 'discord.js';

const {
  DISCORD_TOKEN,
  VERIFY_CHANNEL_ID,
  ADMIN_CHANNEL_ID,
  VERIFIED_ROLE_ID
} = process.env;

if (!DISCORD_TOKEN) throw new Error('Env DISCORD_TOKEN ausente.');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // Necessário para add cargos
    GatewayIntentBits.GuildMessages
  ],
  partials: [Partials.GuildMember, Partials.User]
});

client.once('ready', () => {
  console.log(`✅ Logado como ${client.user.tag}`);
  client.user.setPresence({ activities: [{ name: 'Verificação • /setup-verify' }], status: 'online' });
});

// Slash commands
client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'ping') {
        return interaction.reply({ content: '🏓 Pong!', ephemeral: true });
      }
      if (interaction.commandName === 'setup-verify') {
        if (!VERIFY_CHANNEL_ID) return interaction.reply({ content: '⚠️ VERIFY_CHANNEL_ID não configurado no .env.', ephemeral: true });
        const channel = await client.channels.fetch(VERIFY_CHANNEL_ID).catch(() => null);
        if (!channel || channel.type !== ChannelType.GuildText) {
          return interaction.reply({ content: '⚠️ VERIFY_CHANNEL_ID inválido ou não é canal de texto.', ephemeral: true });
        }

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('verify_open')
            .setLabel('📝 Fazer Formulário')
            .setStyle(ButtonStyle.Primary)
        );

        await channel.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('Verificação de Membro')
              .setDescription([
                '👋 **Bem-vindo(a)!**',
                '',
                'Para solicitar acesso ao servidor, clique no botão abaixo e preencha o formulário.',
                'Nossa equipe irá analisar e responder em breve.',
              ].join('\n'))
              .setColor(Colors.Blurple)
          ],
          components: [row]
        });

        return interaction.reply({ content: `✅ Mensagem de verificação publicada em ${channel}.`, ephemeral: true });
      }
    }

    // Abrir modal
    if (interaction.isButton() && interaction.customId === 'verify_open') {
      const modal = new ModalBuilder()
        .setCustomId('verify_modal')
        .setTitle('Formulário de Verificação');

      const about = new TextInputBuilder()
        .setCustomId('about_you')
        .setLabel('📌 Sobre você')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Se apresente brevemente')
        .setRequired(true);

      const reason = new TextInputBuilder()
        .setCustomId('reason')
        .setLabel('🎯 Motivo para entrar')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Por que você quer entrar?')
        .setRequired(true);

      const row1 = new ActionRowBuilder().addComponents(about);
      const row2 = new ActionRowBuilder().addComponents(reason);

      modal.addComponents(row1, row2);
      return interaction.showModal(modal);
    }

    // Receber modal e mandar para canal admin com botões Aprovar/Recusar
    if (interaction.isModalSubmit() && interaction.customId === 'verify_modal') {
      if (!ADMIN_CHANNEL_ID) {
        return interaction.reply({ content: '⚠️ ADMIN_CHANNEL_ID não configurado no .env.', ephemeral: true });
      }
      const adminChannel = await client.channels.fetch(ADMIN_CHANNEL_ID).catch(() => null);
      if (!adminChannel || adminChannel.type !== ChannelType.GuildText) {
        return interaction.reply({ content: '⚠️ ADMIN_CHANNEL_ID inválido ou não é canal de texto.', ephemeral: true });
      }

      const about = interaction.fields.getTextInputValue('about_you');
      const reason = interaction.fields.getTextInputValue('reason');

      const embed = new EmbedBuilder()
        .setTitle('📩 Nova solicitação de verificação')
        .addFields(
          { name: '👤 Usuário', value: `${interaction.user} (${interaction.user.tag})`, inline: false },
          { name: '📌 Sobre', value: about.slice(0, 1024), inline: false },
          { name: '🎯 Motivo', value: reason.slice(0, 1024), inline: false }
        )
        .setColor(Colors.Orange)
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`approve_${interaction.user.id}`)
          .setLabel('✅ Aprovar')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`deny_${interaction.user.id}`)
          .setLabel('❌ Recusar')
          .setStyle(ButtonStyle.Danger)
      );

      await adminChannel.send({ embeds: [embed], components: [row] });

      return interaction.reply({ content: '✅ Formulário enviado! Aguarde retorno da equipe.', ephemeral: true });
    }

    // Processar botões de aprovação/recusa
    if (interaction.isButton()) {
      const [action, userId] = interaction.customId.split('_');
      if (!['approve', 'deny'].includes(action) || !userId) return;

      // Somente membros com permissão de gerenciar cargos aprovam/recusam
      const member = interaction.guild.members.cache.get(interaction.user.id);
      if (!member?.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return interaction.reply({ content: '❌ Você não tem permissão para aprovar/recusar.', ephemeral: true });
      }

      const targetMember = await interaction.guild.members.fetch(userId).catch(() => null);
      if (!targetMember) {
        return interaction.reply({ content: '⚠️ Não encontrei o usuário.', ephemeral: true });
      }

      if (action === 'approve') {
        if (!VERIFIED_ROLE_ID) {
          return interaction.reply({ content: '⚠️ VERIFIED_ROLE_ID não configurado no .env.', ephemeral: true });
        }
        const role = interaction.guild.roles.cache.get(VERIFIED_ROLE_ID);
        if (!role) {
          return interaction.reply({ content: '⚠️ Cargo de verificado não encontrado.', ephemeral: true });
        }

        await targetMember.roles.add(role, `Aprovado por ${interaction.user.tag}`).catch(() => null);
        await targetMember.send('✅ Você foi **aprovado(a)** e recebeu acesso ao servidor. Bem-vindo(a)!').catch(() => null);

        const updated = EmbedBuilder.from(interaction.message.embeds[0])
          .setColor(Colors.Green)
          .setFooter({ text: `✅ Aprovado por ${interaction.user.tag}` })
          .setTimestamp();

        return interaction.update({ embeds: [updated], components: [] });
      }

      if (action === 'deny') {
        await targetMember.send('⚠️ Sua solicitação de verificação foi **recusada**.').catch(() => null);

        const updated = EmbedBuilder.from(interaction.message.embeds[0])
          .setColor(Colors.Red)
          .setFooter({ text: `❌ Recusado por ${interaction.user.tag}` })
          .setTimestamp();

        return interaction.update({ embeds: [updated], components: [] });
      }
    }
  } catch (err) {
    console.error(err);
    if (interaction.isRepliable()) {
      try { await interaction.reply({ content: '❌ Ocorreu um erro ao processar a interação.', ephemeral: true }); } catch {}
    }
  }
});

client.login(DISCORD_TOKEN);
