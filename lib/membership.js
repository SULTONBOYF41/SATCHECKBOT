// lib/membership.js
const { PRIVATE_CHAT, REQUIRED } = require('./config');

const isMember = async (bot, chatId, userId) => {
  try {
    const m = await bot.telegram.getChatMember(chatId, userId);
    const st = m.status;
    if (['left', 'kicked', 'banned'].includes(st)) return false;
    if (st === 'restricted' && m.is_member === false) return false;
    return true;
  } catch { return false; }
};

const checkAllRequired = async (bot, userId) => {
  for (const c of REQUIRED) {
    const ok = await isMember(bot, c, userId);
    if (!ok) return false;
  }
  return true;
};

const createInviteLink = async (bot) => {
  if (!PRIVATE_CHAT) throw new Error('PRIVATE_CHANNEL_ID noto‘g‘ri yoki yo‘q (-100...)');
  const link = await bot.telegram.createChatInviteLink(PRIVATE_CHAT, {
    member_limit: 1,
    expire_date: Math.floor(Date.now() / 1000) + 24 * 3600
  });
  return link.invite_link;
};

const kickFromPrivate = async (bot, userId) => {
  if (!PRIVATE_CHAT) return;
  try {
    await bot.telegram.banChatMember(PRIVATE_CHAT, userId);
    await bot.telegram.unbanChatMember(PRIVATE_CHAT, userId);
  } catch { }
};

module.exports = { isMember, checkAllRequired, createInviteLink, kickFromPrivate };
