// handlers/enforcer.js
const { checkAllRequired, kickFromPrivate } = require('../lib/membership');
const { getMember, patchMember, listActiveUserIds } = require('../lib/store');

async function enforceMembership(bot, userId, notify = true) {
  const row = await getMember(userId);
  if (!row || row.status !== 'active') return;

  const ok = await checkAllRequired(bot, userId);
  if (ok) {
    await patchMember(userId, { last_check: Date.now() });
    return;
  }

  await kickFromPrivate(bot, userId);
  await patchMember(userId, { status: 'removed', last_check: Date.now() });

  if (notify) {
    try {
      await bot.telegram.sendMessage(
        userId,
        "⚠️ Majburiy kanal(lar)dan chiqib ketgansiz.\n" +
        "Yopiq kanalga kirish bekor qilindi. Qayta a'zo bo‘lib, botda tasdiqlang."
      );
    } catch { }
  }
}

function registerQuickRecheck(bot) {
  const lastPing = new Map();
  const THROTTLE_MS = 10 * 60 * 1000;

  bot.on('message', async (ctx) => {
    const u = ctx.from;
    if (!u || !u.id) return;

    const row = await getMember(u.id);
    if (!row || row.status !== 'active') return;

    const now = Date.now();
    const prev = lastPing.get(u.id) || 0;
    if (now - prev < THROTTLE_MS) return;
    lastPing.set(u.id, now);

    await enforceMembership(bot, u.id, true);
  });
}

async function cronSweep(bot) {
  const ids = await listActiveUserIds();
  for (const uid of ids) await enforceMembership(bot, uid, true);
}

module.exports = { enforceMembership, registerQuickRecheck, cronSweep };
