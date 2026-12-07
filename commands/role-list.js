const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { getGuildConfig } = require('../lib/guildStore');
const config = require('../config.json');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('role-list')
    .setDescription('查看這個伺服器目前設定的身分組選項')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const perGuild = getGuildConfig(interaction.guildId);
    // 這個伺服器還沒用新指令設定過的話，暫時顯示 config.json 的舊預設值
    // （向下相容，讓最早部署的那個伺服器不用重新設定）。
    const roles =
      Array.isArray(perGuild.roles) && perGuild.roles.length > 0
        ? perGuild.roles
        : config.roles;
    if (!roles || roles.length === 0) {
      await interaction.reply({
        content: '目前還沒有設定任何身分組選項，用 /role-add 新增。',
        ephemeral: true,
      });
      return;
    }
    const lines = roles.map(
      (r) => `${r.emoji} ${r.label} → <@&${r.roleId}>（${r.style || 'Secondary'}）`
    );
    await interaction.reply({ content: lines.join('\n'), ephemeral: true });
  },
};
