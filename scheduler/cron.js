const cron = require('node-cron');
const { TZ } = require('../lib/config');
const { db } = require('../lib/db');
const { enforceMembership } = require('../handlers/enforcer');

function registerCron(bot) {
  cron.schedule('*/10 * * * *', async () => {
    const list = db.prepare("SELECT user_id FROM members WHERE status='active'").all();
    for (const { user_id } of list) {
      await enforceMembership(bot, user_id, true);
    }
  }, { timezone: TZ });
}

module.exports = { registerCron };
