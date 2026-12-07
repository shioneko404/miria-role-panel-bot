const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { getGuildConfig, setGuildConfig } = require('../lib/guildStore');
const { checkPanelRole } = require('../lib/roleSafety');

const STYLES = ['Primary', 'Secondary', 'Success', 'Danger'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('role-add')
    .setDescription('新增一個自助領取身分組選項到這個伺服器的面板')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName('標籤').setDescription('按鈕上顯示的文字').setRequired(true)
    )
    .addStringOption((o) =>
      o.setName('emoji').setDescription('按鈕的表情符號').setRequired(true)
    )
    .addRoleOption((o) =>
      o.setName('身分組').setDescription('要指派/取消的身分組').setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName('樣式')
        .setDescription('按鈕顏色（預設 Secondary）')
        .addChoices(...STYLES.map((s) => ({ name: s, value: s })))
        .setRequired(false)
    ),

  async execute(interaction) {
    const label = interaction.options.getString('標籤', true);
    const emoji = interaction.options.getString('emoji', true);
    const role = interaction.options.getRole('身分組', true);
    const style = interaction.options.getString('樣式') || 'Secondary';

    const problem = await checkPanelRole(interaction.guild, role, interaction.member);
    if (problem) {
      await interaction.reply({ content: `❌ ${problem}`, ephemeral: true });
      return;
    }

    const current = getGuildConfig(interaction.guildId);
    const roles = Array.isArray(current.roles) ? [...current.roles] : [];
    const existingIdx = roles.findIndex((r) => r.roleId === role.id);
    const entry = { label, emoji, roleId: role.id, style };
    if (existingIdx >= 0) {
      roles[existingIdx] = entry;
    } else {
      roles.push(entry);
    }
    setGuildConfig(interaction.guildId, { roles });

    await interaction.reply({
      content: `✅ 已新增/更新身分組選項：${emoji} ${label} → <@&${role.id}>\n用 /postroles 重新發布面板讓改動生效。`,
      ephemeral: true,
    });
  },
};
