const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const STYLE_MAP = {
  Primary: ButtonStyle.Primary,
  Secondary: ButtonStyle.Secondary,
  Success: ButtonStyle.Success,
  Danger: ButtonStyle.Danger,
};

function buildPanelMessage(config) {
  const rows = [];
  for (let i = 0; i < config.roles.length; i += 5) {
    const chunk = config.roles.slice(i, i + 5);
    rows.push(
      new ActionRowBuilder().addComponents(
        chunk.map((r) =>
          new ButtonBuilder()
            .setCustomId(`role_toggle:${r.roleId}`)
            .setLabel(r.label)
            .setEmoji(r.emoji)
            .setStyle(STYLE_MAP[r.style] ?? ButtonStyle.Secondary)
        )
      )
    );
  }

  return {
    content: '歡迎來到這裡，領取身分組這種事情就交給大叔我吧。',
    components: rows,
  };
}

module.exports = { buildPanelMessage };
