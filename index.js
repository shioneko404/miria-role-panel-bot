require('dotenv').config();
// 魔女聊天的共用設定（Gemini 金鑰等）放在另一個檔案，.env 的 WITCH_CHAT_ENV 指向它
if (process.env.WITCH_CHAT_ENV) require('dotenv').config({ path: process.env.WITCH_CHAT_ENV });
const fs = require('node:fs');
const path = require('node:path');
const { Client, Collection, GatewayIntentBits, MessageFlags } = require('discord.js');
const config = require('./config.json');
const { buildPanelMessage } = require('./panel');
const { getGuildConfig, setGuildConfig } = require('./lib/guildStore');
const { dangerousPermsOf } = require('./lib/roleSafety');

const { createWitchChat } = require('./lib/witchChat');

// 魔女聊天：有填 Gemini 金鑰才要求 GuildMessages＋MessageContent（被 @ 或回覆時讀對話）
const chatOn = Boolean(process.env.GEMINI_CHAT_API_KEY);
const client = new Client({
  intents: [GatewayIntentBits.Guilds, ...(chatOn ? [GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] : [])],
});
const chat = createWitchChat(client, { dir: __dirname });

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(commandsPath).filter((f) => f.endsWith('.js'))) {
  const command = require(path.join(commandsPath, file));
  client.commands.set(command.data.name, command);
}

// 逐一檢查目前加入的每個伺服器，各自看有沒有設定過面板頻道/身分組，
// 有的話就更新（或補發）那則面板訊息。伺服器之間完全獨立，不會互相
// 影響——這樣同一個 bot 才能真正同時服務多個伺服器。
// --- 魔女聊天（只在開放的伺服器、被 @ 或被回覆時）------------------------------
client.on('messageCreate', (message) => {
  chat.handle(message);
});

client.once('clientReady', async () => {
  console.log(`已登入：${client.user.tag}`);

  for (const guild of client.guilds.cache.values()) {
    try {
      const perGuild = getGuildConfig(guild.id);
      let channelId = perGuild.channelId;
      let roles =
        Array.isArray(perGuild.roles) && perGuild.roles.length > 0
          ? perGuild.roles
          : null;

      // 向下相容：這個伺服器還沒用新指令設定過，但 config.json 裡的舊
      // channelId 剛好屬於這個伺服器 → 沿用舊設定，不用管理員重新設定。
      if (!channelId && config.channelId) {
        const legacyChannel = await guild.channels
          .fetch(config.channelId)
          .catch(() => null);
        if (legacyChannel) {
          channelId = config.channelId;
          roles = roles || config.roles;
        }
      }

      if (!channelId || !roles || roles.length === 0) continue; // 這個伺服器還沒設定，跳過自動發布

      const channel = await guild.channels.fetch(channelId).catch(() => null);
      if (!channel?.isTextBased()) continue;

      if (perGuild.panelMessageId) {
        try {
          const existing = await channel.messages.fetch(perGuild.panelMessageId);
          await existing.edit(buildPanelMessage({ roles }));
          console.log(`✅ 已更新伺服器 ${guild.id} 頻道 ${channel.id} 的身分組面板`);
          continue;
        } catch {
          // 訊息已被刪除，繼續往下重新發送
        }
      }

      const message = await channel.send(buildPanelMessage({ roles }));
      setGuildConfig(guild.id, { channelId, roles, panelMessageId: message.id });
      console.log(`✅ 已在伺服器 ${guild.id} 頻道 ${channel.id} 發布身分組面板`);
    } catch (error) {
      console.error(`❌ 伺服器 ${guild.id} 自動發布身分組面板失敗：`, error);
    }
  }
});

// Discord 規定互動要在 3 秒內回應，否則就失效（Unknown interaction 10062）。
// 失效後再呼叫 reply 會丟例外——以前這個例外沒被接住，整隻 bot 直接崩潰重啟。
// 這個函式負責「能回就回，回不了就記 log」，絕不讓回覆失敗把程式弄掛。
async function safeRespond(interaction, content) {
  const payload = { content, flags: MessageFlags.Ephemeral };
  try {
    if (interaction.deferred) await interaction.editReply({ content });
    else if (interaction.replied) await interaction.followUp(payload);
    else await interaction.reply(payload);
  } catch (error) {
    console.error(`回覆互動失敗（${interaction.customId || interaction.commandName}）：`, error.code || error.message);
  }
}

async function handleRoleButton(interaction) {
  // 第一件事就先 defer（告訴 Discord「收到了，處理中」），之後就有 15 分鐘
  // 可以慢慢加/移身分組，不會因為 Discord API 一時變慢就超過 3 秒失效。
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  } catch (error) {
    // 連 defer 都來不及（例如網路卡住超過 3 秒），這次點擊就放棄，使用者重按即可
    console.error('defer 按鈕互動失敗：', error.code || error.message);
    return;
  }

  const roleId = interaction.customId.split(':')[1];
  const { guild, member } = interaction;

  const role = guild.roles.cache.get(roleId);
  if (!role) {
    await safeRespond(interaction, '找不到這個身分組，請聯絡管理員確認設定。');
    return;
  }

  // 身分組的權限可能在放上面板之後才被改成管理類，按的當下再檢查一次
  if (dangerousPermsOf(role).length > 0) {
    await safeRespond(interaction, '這個身分組現在帶有管理類權限，不能自助領取，請聯絡管理員。');
    return;
  }

  const botMember = guild.members.me ?? (await guild.members.fetchMe());
  if (role.position >= botMember.roles.highest.position) {
    await safeRespond(interaction, '機器人的身分組層級低於此身分組，無法指派，請聯絡管理員調整順序。');
    return;
  }

  try {
    if (member.roles.cache.has(roleId)) {
      await member.roles.remove(roleId);
      await safeRespond(interaction, `已移除身分組：${role.name}`);
    } else {
      await member.roles.add(roleId);
      await safeRespond(interaction, `已取得身分組：${role.name}`);
    }
  } catch (error) {
    console.error('指派身分組失敗：', error.code || error.message);
    await safeRespond(interaction, '指派身分組時發生錯誤。');
  }
}

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction);
      } catch (error) {
        console.error(error);
        await safeRespond(interaction, '執行指令時發生錯誤。');
      }
      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith('role_toggle:')) {
      await handleRoleButton(interaction);
    }
  } catch (error) {
    console.error('處理互動時發生未預期錯誤：', error);
  }
});

// 最後一道防線：任何漏接的錯誤只記 log，不讓整個程式崩潰
process.on('unhandledRejection', (error) => {
  console.error('未處理的 Promise 錯誤：', error);
});
client.on('error', (error) => {
  console.error('Discord client 錯誤：', error);
});

client.login(process.env.DISCORD_TOKEN);
