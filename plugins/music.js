'use strict';

const { sendReaction } = require('../utils/common');

async function handler(message, sock, reply, isGroup, body) {
  const query = String(body || '').replace(/^#pashrof\s*/i, '').trim();
  if (!query) {
    return reply('🎵 اكتب اسم الأغنية أو الفنان بعد الأمر.\nمثال: #pashrof Amr Diab');
  }

  const url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
  try {
    await sock.sendMessage(message.key.remoteJid, {
      text: '🎧 دي نتائج البحث على YouTube:\n' + url + '\n\nتأكد من حقوق الاستخدام قبل مشاركة أي مقطع.',
    }, { quoted: message });
    await sendReaction(sock, message, '✅');
  } catch {
    await sendReaction(sock, message, '❌');
    return reply('❌ مقدرتش أرسل نتائج البحث. جرّب تاني.');
  }
}

module.exports = { command: '#pashrof', aliases: [], handler };
