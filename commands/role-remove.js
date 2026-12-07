const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { getGuildConfig, setGuildConfig } = require('../lib/guildStore');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('role-remove')
    .setDescription('從這個伺服器的面板移除一個身分組選項')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addStringOption((o) =>
      o.setName('標籤').setDescription('要移除的按鈕標籤').setRequired(true)
    ),

  async execute(interaction) {
    const label = interaction.options.getString('標籤', true);
    const current = getGuildConfig(interaction.guildId);
    const roles = Array.isArray(current.roles) ? current.roles : [];
    const next = roles.filter((r) => r.label !== label);
    if (next.length === roles.length) {
      await interaction.reply({
        content: `找不到標籤是「${label}」的選項。`,
        ephemeral: true,
      });
      return;
    }
    setGuildConfig(interaction.guildId, { roles: next });
    await interaction.reply({
      content: `✅ 已移除：${label}\n用 /postroles 重新發布面板讓改動生效。`,
      ephemeral: true,
    });
  },
};
