// scheduler/cron.js
const cron = require('node-cron');
const { TZ } = require('../lib/config');
const { cronSweep } = require('../handlers/enforcer');

function registerCron(bot) {
  cron.schedule('*/10 * * * *', async () => {
    await cronSweep(bot);
  }, { timezone: TZ });
}

module.exports = { registerCron };
