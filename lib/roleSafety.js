'use strict';

// 自助領取面板只能放「安全」的身分組：任何人按一下就能拿到，所以不能帶
// 管理類權限，也不能比設定者自己的最高身分組還高（避免有「管理身分組」權限
// 的人把管理員身分組放上面板，讓所有人自己領）。
const { PermissionFlagsBits } = require('discord.js');

const DANGEROUS = [
  [PermissionFlagsBits.Administrator, '管理員'],
  [PermissionFlagsBits.ManageGuild, '管理伺服器'],
  [PermissionFlagsBits.ManageRoles, '管理身分組'],
  [PermissionFlagsBits.ManageChannels, '管理頻道'],
  [PermissionFlagsBits.ManageWebhooks, '管理 Webhook'],
  [PermissionFlagsBits.ManageMessages, '管理訊息'],
  [PermissionFlagsBits.ManageNicknames, '管理暱稱'],
  [PermissionFlagsBits.ManageGuildExpressions, '管理表情符號'],
  [PermissionFlagsBits.ManageEvents, '管理活動'],
  [PermissionFlagsBits.ManageThreads, '管理討論串'],
  [PermissionFlagsBits.KickMembers, '踢出成員'],
  [PermissionFlagsBits.BanMembers, '封鎖成員'],
  [PermissionFlagsBits.ModerateMembers, '禁言成員'],
  [PermissionFlagsBits.MentionEveryone, '提及 @everyone'],
  [PermissionFlagsBits.ViewAuditLog, '檢視審核紀錄'],
  [PermissionFlagsBits.MoveMembers, '移動成員'],
  [PermissionFlagsBits.MuteMembers, '將成員靜音'],
  [PermissionFlagsBits.DeafenMembers, '拒聽成員'],
];

// 回傳 null = 可以放；否則回傳不行的原因。
function dangerousPermsOf(role) {
  return DANGEROUS.filter(([p]) => role.permissions.has(p, false)).map(([, n]) => n);
}

async function checkPanelRole(guild, role, invoker) {
  if (role.id === guild.id) return '不能使用 @everyone。';
  if (role.managed) return '這是機器人或整合服務自動管理的身分組，不能手動指派。';
  const bad = dangerousPermsOf(role);
  if (bad.length > 0) {
    return `這個身分組帶有管理類權限（${bad.join('、')}），放上自助面板等於讓任何人都能拿到，所以不行。`;
  }
  const me = guild.members.me ?? (await guild.members.fetchMe());
  if (role.position >= me.roles.highest.position) {
    return '這個身分組的層級比我（米莉亞）的最高身分組還高或一樣高，我沒辦法指派。請把我的身分組往上拉。';
  }
  if (invoker && guild.ownerId !== invoker.id && role.position >= invoker.roles.highest.position) {
    return '你只能放比你自己最高身分組還低的身分組。';
  }
  return null;
}

module.exports = { checkPanelRole, dangerousPermsOf };
