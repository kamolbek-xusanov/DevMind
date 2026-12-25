// Barcha yo'nalishlar savollarini bitta ro'yxatga yig'adi:
//  - javascript.js: dastlabki 32 ta savol,
//  - ../bank/*.md: qolgan hamma savollar (yangi savollar shu yerga qo'shiladi).
module.exports = [...require('./javascript'), ...require('../bank').questions];
