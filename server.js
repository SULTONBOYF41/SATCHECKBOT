const express = require('express');
const { Telegraf } = require('telegraf');
const { BOT_TOKEN, USE_WEBHOOK, PORT } = require('./lib/config');
const { registerBasicHandlers } = require('./handlers/basic');
const { registerQuickRecheck } = require('./handlers/enforcer');
const { registerCron } = require('./scheduler/cron');

const bot = new Telegraf(BOT_TOKEN);
const app = express();

// Handlers
registerBasicHandlers(bot);
registerQuickRecheck(bot);
registerCron(bot);

// Webhook yoki polling
if (USE_WEBHOOK) {
  const path = `/webhook/${BOT_TOKEN}`;
  app.use(express.json());
  app.use(bot.webhookCallback(path));
  bot.telegram.setWebhook(`${process.env.WEBHOOK_DOMAIN}${path}`);
  app.get('/', (_, res) => res.send('ok'));
  app.listen(PORT, () => console.log('Listening on ' + PORT));
} else {
  bot.launch().then(() => console.log('Bot started with long polling'));
}

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
