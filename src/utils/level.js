// Foizdan bilim darajasi. Chegaralar bitta joyda turadi.
const LEVELS = [
  [90, 'Yuqori'],
  [75, 'Yaxshi'],
  [55, "O'rta"],
  [35, 'Asosiy'],
  [0, "Boshlang'ich"],
];

const levelOf = (percent) => LEVELS.find(([min]) => percent >= min)[1];

const percentOf = (part, total) => (total === 0 ? 0 : Math.round((part / total) * 100));

module.exports = { levelOf, percentOf };
