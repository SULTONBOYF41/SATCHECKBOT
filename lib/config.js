require('dotenv').config();

const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) throw new Error('BOT_TOKEN topilmadi (.env ni to‘ldiring)');

const REQUIRED = (process.env.REQUIRED_CHANNELS || '')
  .split(',').map(s => s.trim()).filter(Boolean); // @kanal1,@kanal2

const ADMINS = (process.env.ADMIN_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);

const isValidChannelId = (v) => /^-100\d{5,}$/.test(String(v));
const PRIVATE_CHAT_RAW = process.env.PRIVATE_CHANNEL_ID || '';
const PRIVATE_CHAT = isValidChannelId(PRIVATE_CHAT_RAW) ? PRIVATE_CHAT_RAW : null;

const USE_WEBHOOK = !!process.env.WEBHOOK_DOMAIN;
const PORT = process.env.PORT || 10000;
const TZ = process.env.TZ || 'Asia/Tashkent';
const DB_PATH = process.env.DB_PATH || 'data.sqlite';

module.exports = {
  BOT_TOKEN, REQUIRED, ADMINS, PRIVATE_CHAT, USE_WEBHOOK, PORT, TZ, DB_PATH,
  isValidChannelId
};
