'use strict';

const INFO_TEXT = [
  '╭━━〔 ASHROF BOT ⚡〕━━╮',
  '',
  '✨ أهلاً بيك في عالم ASHROF!',
  '🤖 أدوات واتساب للملصقات والوسائط.',
  '',
  '━━━〔 ⚡ الأوامر 〕━━━',
  '',
  '🎬 #ashrof',
  'حوّل صورة لملصق ثابت أو فيديو بصوت لملصق بالصوت.',
  '📥 #dashrof',
  'تنزيل فيديو عام من TikTok وInstagram وYouTube وFacebook.',
  '🎵 #pashrof',
  'البحث عن الأغاني والمقاطع على YouTube.',
  '📌 #info',
  'عرض معلومات البوت وطريقة استخدامه.',
  '🔒 #status',
  'للمالك فقط: أعد إرسال صورة أو فيديو أرسلته للبوت يدويًا، بالرد عليه وكتابة #status.',
  '',
  '┅┅━〔 💡 طريقة استخدام #ashrof 〕┅┅━',
  '1️⃣ ابعت فيديو فيه صوت أو صورة.',
  '2️⃣ اعمل رد على الوسائط واكتب #ashrof.',
  '3️⃣ استنى المعالجة وهيجيلك الملصق.',
  '',
  '⚠️ #status لا يبحث عن حالات أشخاص بأرقام هواتفهم؛ لازم تبعت الحالة للبوت بنفسك أولًا.',
  '',
  '┅┅━〔 📩 الدعم 〕┅┅━',
  '💬 https://wa.me/ashrof',
].join('\\n');

async function handler(message, sock) {
  const jid = message.key.remoteJid;
  await sock.sendMessage(jid, { text: INFO_TEXT }, { quoted: message });
}

module.exports = { command: '#info', aliases: [], handler };
