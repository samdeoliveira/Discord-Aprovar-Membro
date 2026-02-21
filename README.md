# Discord Verify Bot (Seguro, sem Sapphire)

Bot de verificação com **Slash Commands** e **Modal**, 100% em `discord.js v14` (sem @sapphire/framework).

## Funcionalidades
- `/setup-verify` posta uma mensagem com botão **📝 Fazer Formulário** no canal configurado.
- Ao clicar, abre um **modal** (formulário) com campos básicos.
- O envio gera um **embed** no canal **ADMIN_CHANNEL_ID** com botões **Aprovar** / **Recusar**.
- **Aprovar**: adiciona `VERIFIED_ROLE_ID` ao usuário e envia DM confirmando.
- **Recusar**: envia DM informando a recusa (sem punições).

> **Importante**: habilite o *Privileged Intent* **SERVER MEMBERS INTENT** no portal do Discord, 
> pois adicionamos cargo via API.

## Setup
1. Crie o app/bot no portal do Discord; pegue o **TOKEN** e **APPLICATION_ID**.
2. Copie `.env.example` para `.env` e preencha os valores.
3. Instale dependências:
   ```bash
   npm install
   ```
4. Registre os comandos no seu servidor:
   ```bash
   npm run deploy
   ```
5. Rode o bot:
   ```bash
   npm start
   ```

## Variáveis de Ambiente
- `DISCORD_TOKEN`: token do bot.
- `APPLICATION_ID`: ID do aplicativo.
- `GUILD_ID`: ID do **seu servidor** (para registrar comandos de guild).
- `VERIFY_CHANNEL_ID`: canal onde o `/setup-verify` vai postar a mensagem.
- `ADMIN_CHANNEL_ID`: canal onde chegam os formulários para staff analisar.
- `VERIFIED_ROLE_ID`: cargo que será dado no **Aprovar**.

## Permissões / Intents
- Convite do bot: escopos `bot applications.commands`.
- Permissões: `Manage Roles` (para adicionar cargo), opção de enviar mensagens embutidas.
- Intents: ative **Server Members Intent** no portal.
