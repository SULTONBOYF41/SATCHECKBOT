// server.js
require('dotenv').config();

const express = require('express');
const { Telegraf } = require('telegraf');

// Ichki modullar
const { BOT_TOKEN, USE_WEBHOOK, PORT } = require('./lib/config');
const { registerBasicHandlers } = require('./handlers/basic');
const { registerQuickRecheck } = require('./handlers/enforcer');
const { registerCron } = require('./scheduler/cron');

// --- Bot & App ---
if (!BOT_TOKEN) {
  throw new Error('BOT_TOKEN topilmadi. Environment variables ni tekshiring.');
}
const bot = new Telegraf(BOT_TOKEN);
const app = express();

// --- Handlers ---
registerBasicHandlers(bot);
registerQuickRecheck(bot);
registerCron(bot);

// --- Webhook (Render) yoki Polling (lokal/polling) ---
if (USE_WEBHOOK) {
  // $ ishlatmaymiz: stringlarni + bilan biriktiramiz
  const path = '/webhook/' + BOT_TOKEN;

  app.use(express.json());
  app.use(bot.webhookCallback(path));

  const domain = process.env.WEBHOOK_DOMAIN; // masalan: https://satcheckbot.onrender.com
  if (!domain || !/^https?:\/\/.+/i.test(domain)) {
    console.warn('⚠️ WEBHOOK_DOMAIN noto‘g‘ri yoki yo‘q. Webhook to‘g‘ri ishlamasligi mumkin.');
  } else {
    bot.telegram.setWebhook(domain + path);
  }

  app.get('/', function (_req, res) { res.send('ok'); });
  app.listen(PORT, function () { console.log('Listening on ' + PORT); });

  // Webhook rejimi: bot.stop() chaqirmaymiz
  process.once('SIGINT', function () { process.exit(0); });
  process.once('SIGTERM', function () { process.exit(0); });

} else {
  // Polling rejimi
  bot.launch().then(function () { console.log('Bot started with long polling'); });

  // Polling rejimi: bot.stop() bor
  process.once('SIGINT', function () { bot.stop('SIGINT'); });
  process.once('SIGTERM', function () { bot.stop('SIGTERM'); });

  // Lokal health-check endpoint
  app.get('/', function (_req, res) { res.send('ok (polling)'); });
  app.listen(PORT, function () { console.log('Listening on ' + PORT); });
}