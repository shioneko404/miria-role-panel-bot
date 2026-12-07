const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const config = require('../config.json');
const { buildPanelMessage } = require('../panel');
const { getGuildConfig, setGuildConfig } = require('../lib/guildStore');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('postroles')
    .setDescription('在此頻道發布身分組自助領取面板')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction) {
    const perGuild = getGuildConfig(interaction.guildId);
    // 這個伺服器還沒用 /role-add 設定過的話，暫時用 config.json 的舊預設值
    // （向下相容，讓最早部署的那個伺服器不用重新設定）。
    const roles =
      Array.isArray(perGuild.roles) && perGuild.roles.length > 0
        ? perGuild.roles
        : config.roles;
    if (!roles || roles.length === 0) {
      await interaction.reply({
        content: '尚未設定任何身分組，先用 /role-add 新增至少一個。',
        ephemeral: true,
      });
      return;
    }

    const message = await interaction.channel.send(buildPanelMessage({ roles }));
    // 記住這個伺服器的面板位置與身分組清單，bot 重啟時才能自動更新同一則
    // 訊息（見 index.js 的 clientReady），不用管理員每次重啟都手動重發。
    setGuildConfig(interaction.guildId, {
      channelId: interaction.channelId,
      roles,
      panelMessageId: message.id,
    });
    await interaction.reply({ content: '✅ 面板已發布。', ephemeral: true });
  },
};
