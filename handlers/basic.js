const { Markup } = require('telegraf');
const { db } = require('../lib/db');
const { REQUIRED, PRIVATE_CHAT } = require('../lib/config');
const { checkAllRequired, createInviteLink } = require('../lib/membership');

function registerBasicHandlers(bot) {
  // Kanal ID logger: yopiq kanalda xabar tashlasangiz, konsolda ID chiqadi
  bot.on('channel_post', (ctx) => {
    try { console.log('Channel ID:', ctx.update.channel_post.chat.id); } catch {}
  });

  bot.start(async (ctx) => {
    await ctx.reply(
      "Salom! Avval telefon raqamingni ulash.\n" +
      "Keyin majburiy kanallarga a'zo bo‘lib, “✅ Tasdiqlash” ni bosing.",
      Markup.keyboard([
        Markup.button.contactRequest("��� Kontaktni ulashish")
      ]).resize().oneTime()
    );
  });

  bot.on('contact', async (ctx) => {
    const c = ctx.message.contact;
    const u = ctx.from;

    db.prepare(`
      INSERT OR REPLACE INTO members(user_id, username, first_name, phone, status)
      VALUES(?, ?, ?, ?, COALESCE((SELECT status FROM members WHERE user_id=?),'pending'))
    `).run(u.id, u.username || null, u.first_name || null, c.phone_number, u.id);

    const rows = REQUIRED.map(un => [Markup.button.url(un, `https://t.me/${un.replace('@','')}`)]);
    await ctx.reply(
      "Quyidagi kanallarga a'zo bo‘ling, so‘ng “✅ Tasdiqlash” tugmasini bosing:",
      Markup.inlineKeyboard([
        ...rows,
        [Markup.button.callback("✅ Tasdiqlash", "verify")]
      ])
    );
  });

  bot.action('verify', async (ctx) => {
    const userId = ctx.from.id;
    const ok = await checkAllRequired(bot, userId);
    if (!ok) return ctx.answerCbQuery("Hali barcha kanalga a'zo emassan. Tekshir!", { show_alert: true });

    if (!PRIVATE_CHAT) {
      try { await ctx.deleteMessage(); } catch {}
      return ctx.reply(
        "Tasdiqlandi, lekin yopiq kanal ID hali o‘rnatilmagan.\n" +
        "Admin: server logdan 'Channel ID' ni olib, .env dagi PRIVATE_CHANNEL_ID ga kiriting (-100...). " +
        "Keyin botni qayta ishga tushiring."
      );
    }

    try {
      const link = await createInviteLink(bot);
      db.prepare("UPDATE members SET status='active', granted_at=?, last_check=? WHERE user_id=?")
        .run(Date.now(), Date.now(), userId);
      try { await ctx.deleteMessage(); } catch {}
      await ctx.reply(`✅ Tasdiqlandi.\nYopiq kanalga kirish: ${link}`, { disable_web_page_preview: true });
    } catch {
      try { await ctx.deleteMessage(); } catch {}
      await ctx.reply("Invite link yaratmadi. Bot yopiq kanalda admin va ID to‘g‘riligini tekshiring.");
    }
  });

  // /verify — tugma ishlamasa zaxira
  bot.command('verify', async (ctx) => {
    const userId = ctx.from.id;
    const ok = await checkAllRequired(bot, userId);
    if (!ok) return ctx.reply("Hali barcha kanalga a’zo emassiz. Avval a’zo bo‘ling.");

    if (!PRIVATE_CHAT) {
      return ctx.reply(
        "Tasdiqlandi, lekin yopiq kanal ID hali o‘rnatilmagan.\n" +
        "Admin: server logdan 'Channel ID' ni olib, PRIVATE_CHANNEL_ID ga yozing."
      );
    }

    try {
      const link = await createInviteLink(bot);
      db.prepare("UPDATE members SET status='active', granted_at=?, last_check=? WHERE user_id=?")
        .run(Date.now(), Date.now(), userId);
      await ctx.reply(`✅ Tasdiqlandi.\nYopiq kanalga kirish: ${link}`, { disable_web_page_preview: true });
    } catch {
      await ctx.reply("Invite link yaratilmadi. Admin ruxsatlari va ID ni tekshiring.");
    }
  });

  // /help
  bot.command('help', async (ctx) => {
    await ctx.reply(
      "Qanday ishlaydi:\n" +
      "1) /start → ��� kontaktni ulashish\n" +
      "2) Majburiy kanallarga a’zo bo‘ling\n" +
      "3) /verify yoki ✅ Tasdiqlash tugmasi\n\n" +
      "❗️ Majburiy kanallardan chiqsangiz, yopiq kanalga kirish bekor qilinadi."
    );
  });

  // /channels
  bot.command('channels', async (ctx) => {
    const list = REQUIRED.length ? REQUIRED.join('\n') : 'Hozircha belgilanmagan.';
    await ctx.reply("Majburiy kanallar:\n" + list);
  });
}

module.exports = { registerBasicHandlers };
