// Rejali ishlar ro'yxati: scheduler shularni navbat bilan tekshiradi.
const { runDaily } = require('./services/dailyService');
const { runWeekly } = require('./services/weeklyService');
const { runDigest } = require('./services/digestService');
const { sendDailyInvite } = require('./bot/handlers/test');
const { sendWeeklyReport, sendDigest } = require('./bot/handlers/reports');

// Kalit bo'yicha tugagan ish eslab qolinadi, aks holda har 15 soniyada bazaga bekorga so'rov ketadi
function job(name, runner, options) {
  let done = null;
  return {
    name,
    async run({ now, shouldStop }) {
      const result = await runner({ ...options, now, shouldStop, doneKey: done });
      if (result?.completed) done = result.key;
      return result;
    },
  };
}

const createJobs = (api, { timezone, adminIds }) => [
  job('Kundalik test', runDaily, { timezone, send: (user, info) => sendDailyInvite(api, user, info) }),
  job('Haftalik hisobot', runWeekly, { timezone, send: (user, report) => sendWeeklyReport(api, user, report) }),
  job('Admin xulosasi', runDigest, { timezone, adminIds, send: (user, digest) => sendDigest(api, user, digest, timezone) }),
];

module.exports = { job, createJobs };
