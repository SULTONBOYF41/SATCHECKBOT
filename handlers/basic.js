// handlers/basic.js
const { Markup } = require('telegraf');
const { REQUIRED, PRIVATE_CHAT } = require('../lib/config');
const { checkAllRequired, createInviteLink } = require('../lib/membership');
const { upsertMember, patchMember, getMember } = require('../lib/store');

function registerBasicHandlers(bot) {
  bot.on('channel_post', (ctx) => {
    try { console.log('Channel ID:', ctx.update.channel_post.chat.id); } catch { }
  });

  bot.start(async (ctx) => {
    await ctx.reply(
      "Salom! Avval telefon raqamingni ulash.\n" +
      "Keyin majburiy kanallarga a'zo bo‘lib, “✅ Tasdiqlash” ni bosing.",
      Markup.keyboard([Markup.button.contactRequest("📱 Kontaktni ulashish")]).resize().oneTime()
    );
  });

  bot.on('contact', async (ctx) => {
    const c = ctx.message.contact;
    const u = ctx.from;

    const prev = await getMember(u.id);
    await upsertMember(u.id, {
      username: u.username || '',
      first_name: u.first_name || '',
      phone: c.phone_number || '',
      status: prev?.status || 'pending',
    });

    const rows = REQUIRED.map(un => [Markup.button.url(un, `https://t.me/${un.replace('@', '')}`)]);
    await ctx.reply(
      "Quyidagi kanallarga a'zo bo‘ling, so‘ng “✅ Tasdiqlash” tugmasini bosing:",
      Markup.inlineKeyboard([...rows, [Markup.button.callback("✅ Tasdiqlash", "verify")]])
    );
  });

  bot.action('verify', async (ctx) => {
    const userId = ctx.from.id;
    const ok = await checkAllRequired(bot, userId);
    if (!ok) return ctx.answerCbQuery("Hali barcha kanalga a'zo emassan. Tekshir!", { show_alert: true });

    if (!PRIVATE_CHAT) {
      try { await ctx.deleteMessage(); } catch { }
      return ctx.reply(
        "Tasdiqlandi, lekin yopiq kanal ID hali o‘rnatilmagan.\n" +
        "Admin: server logdan 'Channel ID' ni olib, PRIVATE_CHANNEL_ID ga yozing."
      );
    }
    try {
      const link = await createInviteLink(bot);
      await patchMember(userId, { status: 'active', granted_at: Date.now(), last_check: Date.now() });
      try { await ctx.deleteMessage(); } catch { }
      await ctx.reply(`✅ Tasdiqlandi.\nYopiq kanalga kirish: ${link}`, { disable_web_page_preview: true });
    } catch {
      try { await ctx.deleteMessage(); } catch { }
      await ctx.reply("Invite link yaratilmadi. Bot admin va ID to‘g‘ri ekanini tekshiring.");
    }
  });

  // /verify — zaxira
  bot.command('verify', async (ctx) => {
    const userId = ctx.from.id;
    const ok = await checkAllRequired(bot, userId);
    if (!ok) return ctx.reply("Hali barcha kanalga a’zo emassiz. Avval a’zo bo‘ling.");
    if (!PRIVATE_CHAT) return ctx.reply("PRIVATE_CHANNEL_ID hali o‘rnatilmagan (-100...).");
    try {
      const link = await createInviteLink(bot);
      await patchMember(userId, { status: 'active', granted_at: Date.now(), last_check: Date.now() });
      await ctx.reply(`✅ Tasdiqlandi.\nYopiq kanalga kirish: ${link}`, { disable_web_page_preview: true });
    } catch {
      await ctx.reply("Invite link yaratilmadi. Admin ruxsatlari va ID ni tekshiring.");
    }
  });

  // /help
  bot.command('help', async (ctx) => {
    await ctx.reply(
      "Qanday ishlaydi:\n" +
      "1) /start → 📱 kontaktni ulashish\n" +
      "2) Majburiy kanallarga a’zo bo‘ling\n" +
      "3) /verify yoki ✅ Tasdiqlash\n\n" +
      "❗️ Majburiy kanaldan chiqsangiz, yopiq kanalga kirish bekor qilinadi."
    );
  });

  // /channels
  bot.command('channels', async (ctx) => {
    const list = REQUIRED.length ? REQUIRED.join('\n') : 'Hozircha belgilanmagan.';
    await ctx.reply("Majburiy kanallar:\n" + list);
  });
}

module.exports = { registerBasicHandlers };
