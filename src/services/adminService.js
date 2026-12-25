// Admin paneli uchun ma'lumotlar. Ruxsat tekshiruvi handlers/admin.js da.
const mongoose = require('mongoose');
const { User, Category, Topic, Question, TestSession, DailyDelivery, JobRun } = require('../models');
const { QUESTION_STATUS, SESSION_STATUS, SESSION_TYPE, TEST_SIZE } = require('../config/constants');
const { percentOf } = require('../utils/level');
const { countReady } = require('./selectionService');

const DAY = 24 * 3600 * 1000;
const ago = (days) => new Date(Date.now() - days * DAY);

async function getUserStats() {
  const [total, newWeek, active1, active7, active30, blocked, dailyOff] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: ago(7) } }),
    User.countDocuments({ lastActiveAt: { $gte: ago(1) } }),
    User.countDocuments({ lastActiveAt: { $gte: ago(7) } }),
    User.countDocuments({ lastActiveAt: { $gte: ago(30) } }),
    User.countDocuments({ isBlocked: true }),
    User.countDocuments({ dailyEnabled: false }),
  ]);
  return { total, newWeek, active1, active7, active30, blocked, dailyOff };
}

async function getQuestionStats() {
  const [byStatus, byDifficulty] = await Promise.all([
    Question.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Question.aggregate([{ $match: { status: QUESTION_STATUS.ACTIVE } }, { $group: { _id: '$difficulty', n: { $sum: 1 } } }]),
  ]);
  const status = Object.fromEntries(byStatus.map((r) => [r._id, r.n]));
  const difficulty = Object.fromEntries(byDifficulty.map((r) => [r._id, r.n]));
  return { total: byStatus.reduce((s, r) => s + r.n, 0), status, difficulty };
}

async function getCategoryStats() {
  const [categories, topics, questions] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Topic.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]),
    Question.aggregate([
      { $match: { status: QUESTION_STATUS.ACTIVE } },
      { $group: { _id: '$category', n: { $sum: 1 } } },
    ]),
  ]);
  const count = (rows, id) => rows.find((r) => String(r._id) === String(id))?.n || 0;
  return categories.map((c) => ({ ...c, topics: count(topics, c._id), questions: count(questions, c._id) }));
}

async function getTestStats() {
  const [completed, inProgress, daily, today, [answers]] = await Promise.all([
    TestSession.countDocuments({ status: SESSION_STATUS.COMPLETED }),
    TestSession.countDocuments({ status: SESSION_STATUS.IN_PROGRESS }),
    TestSession.countDocuments({ type: SESSION_TYPE.DAILY, status: SESSION_STATUS.COMPLETED }),
    TestSession.countDocuments({ status: SESSION_STATUS.COMPLETED, completedAt: { $gte: ago(1) } }),
    TestSession.aggregate([
      { $unwind: '$items' },
      { $match: { 'items.selectedIndex': { $type: 'number' } } },
      { $group: { _id: null, n: { $sum: 1 }, correct: { $sum: { $cond: ['$items.isCorrect', 1, 0] } } } },
    ]),
  ]);
  const { n = 0, correct = 0 } = answers || {};
  return { completed, inProgress, daily, today, answers: n, percent: percentOf(correct, n) };
}

async function getSystemStatus() {
  const job = await JobRun.findOne({ _id: /^daily:/ }).sort({ _id: -1 }).lean();
  const deliveries = job
    ? await DailyDelivery.aggregate([
        { $match: { dayKey: job._id.slice('daily:'.length) } },
        { $group: { _id: '$status', n: { $sum: 1 } } },
      ])
    : [];
  return {
    db: mongoose.connection.readyState === 1,
    uptimeMinutes: Math.floor(process.uptime() / 60),
    memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    job,
    deliveries: Object.fromEntries(deliveries.map((d) => [d._id, d.n])),
  };
}

// Yo'nalishni ochadi yoki yopadi. Savoli yetmaydigan yo'nalish ochilmaydi.
async function setCategoryActive(categoryId, isActive) {
  if (isActive) {
    const available = await countReady([new mongoose.Types.ObjectId(categoryId)]);
    if (available < TEST_SIZE) return { type: 'not_enough', available };
  }
  const { matchedCount } = await Category.updateOne({ _id: categoryId }, { $set: { isActive } });
  return { type: matchedCount ? 'ok' : 'not_found' };
}

module.exports = { getUserStats, getQuestionStats, getCategoryStats, getTestStats, getSystemStatus, setCategoryActive };
