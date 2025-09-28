const { db } = require('../lib/db');
const { PRIVATE_CHAT } = require('../lib/config');
const { checkAllRequired, kickFromPrivate } = require('../lib/membership');

async function enforceMembership(bot, userId, notify = true) {
  const row = db.prepare("SELECT status FROM members WHERE user_id=?").get(userId);
  if (!row || row.status !== 'active') return;

  const ok = await checkAllRequired(bot, userId);
  if (ok) {
    db.prepare("UPDATE members SET last_check=? WHERE user_id=?").run(Date.now(), userId);
    return;
  }

  await kickFromPrivate(bot, userId);
  db.prepare("UPDATE members SET status='removed', last_check=? WHERE user_id=?")
    .run(Date.now(), userId);

  if (notify) {
    try {
      await bot.telegram.sendMessage(
        userId,
        "⚠️ Siz majburiy kanal(lar)dan chiqib ketgansiz.\n" +
        "Shu sabab yopiq kanalga kirish bekor qilindi. Qayta a'zo bo‘lib, botda tasdiqlang."
      );
    } catch {}
  }
}

function registerQuickRecheck(bot) {
  const lastPing = new Map();
  const THROTTLE_MS = 10 * 60 * 1000; // 10 daqiqa

  bot.on('message', async (ctx) => {
    const u = ctx.from;
    if (!u || !u.id || !PRIVATE_CHAT) return;

    const row = db.prepare("SELECT status FROM members WHERE user_id=?").get(u.id);
    if (!row || row.status !== 'active') return;

    const now = Date.now();
    const prev = lastPing.get(u.id) || 0;
    if (now - prev < THROTTLE_MS) return;
    lastPing.set(u.id, now);

    await enforceMembership(bot, u.id, true);
  });
}

module.exports = { enforceMembership, registerQuickRecheck };
