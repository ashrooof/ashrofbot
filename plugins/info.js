'use strict';

const INFO_TEXT = [
  '╭━━〔 ASHROF BOT ⚡〕━━╮',
  '',
  '✨ أهلاً بيك في عالم ASHROF!!',
  '🤖 بوت صناعة ملصقات واتساب بالصوت.',
  '',
  '━━━〔 ⚡ الأوامر 〕━━━',
  '',
  '🎬 #ashrof',
  'حوّل فيديو إلى ملصق واتساب بالصوت أو صورة إلى ملصق ثابت.',
  '📌 #info',
  'عرض معلومات البوت وطريقة استخدامه.',
  '',
  '┅┅━〔 💡 طريقة الاستخدام 〕┅┅━',
  '1️⃣ ابعت فيديو فيه صوت أو صورة.',
  '2️⃣ اعمل رد على الوسائط واكتب "#ashrof".',
  '3️⃣ استنى المعالجة وهيجيلك الملصق.',
  '┅┅━〔 📩 الدعم والشكاوى 〕┅┅━',
  '',
  '⚠️ عندك مشكلة أو اقتراح؟',
  '💬 تواصل مع المطوّر مباشرة:',
  '🤴🏻: https://wa.me/ashrof 🍃',
].join('\n');

async function handler(message, sock) {
  const jid = message.key.remoteJid;
  await sock.sendMessage(jid, { text: INFO_TEXT }, { quoted: message });
}

module.exports = { command: '#info', aliases: [], handler };
