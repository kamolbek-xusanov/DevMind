const mongoose = require('mongoose');

// Rejali ish qulfi: bir nechta server nusxasidan faqat bittasi ishni bajaradi.
const schema = new mongoose.Schema(
  {
    _id: { type: String }, // masalan, "daily:2026-12-26"
    owner: { type: String, default: null },
    lockUntil: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('JobRun', schema);
