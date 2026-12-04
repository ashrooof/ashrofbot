'use strict';

const { downloadContentFromMessage } = require('../utils/baileys');
const { sendReaction, unwrapMessage } = require('../utils/common');

const MAX_STATUS_SIZE = 50 * 1024 * 1024;

function getQuotedMedia(message) {
  const current = unwrapMessage(message?.message) || {};
  for (const value of Object.values(current)) {
    const quoted = unwrapMessage(value?.contextInfo?.quotedMessage);
    if (!quoted) continue;
    if (quoted.imageMessage) return { content: quoted.imageMessage, type: 'image', kind: 'image' };
    if (quoted.videoMessage) return { content: quoted.videoMessage, type: 'video', kind: 'video' };
  }
  return null;
}

async function downloadMedia(content, type) {
  const stream = await downloadContentFromMessage(content, type);
  const chunks = [];
  let size = 0;

  for await (const chunk of stream) {
    size += chunk.length;
    if (size > MAX_STATUS_SIZE) {
      stream.destroy();
      throw new Error('MEDIA_TOO_LARGE');
    }
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

async function handler(message, sock, reply) {
  const jid = message.key.remoteJid;
  const media = getQuotedMedia(message);

  if (!media) {
    return reply('📌 ابعت الحالة للبوت يدويًا أو حوّلها له، وبعدها اعمل رد على الصورة أو الفيديو واكتب #status.\n⚠️ الأمر لا يبحث عن حالات أشخاص بأرقام هواتفهم.');
  }

  if (Number(media.content.fileLength) > MAX_STATUS_SIZE) {
    return reply('❌ حجم الوسائط أكبر من الحد المسموح (50 ميجابايت).');
  }

  try {
    await sendReaction(sock, message, '⏳');
    const buffer = await downloadMedia(media.content, media.type);
    if (!buffer.length) throw new Error('EMPTY_MEDIA');

    const payload = media.kind === 'image'
      ? { image: buffer, caption: '♻️ تمت إعادة إرسال الصورة.' }
      : { video: buffer, caption: '♻️ تمت إعادة إرسال الفيديو.' };

    await sock.sendMessage(jid, payload, { quoted: message });
    await sendReaction(sock, message, '✅');
  } catch (error) {
    if (error.message === 'MEDIA_TOO_LARGE') {
      return reply('❌ حجم الوسائط أكبر من الحد المسموح (50 ميجابايت).');
    }
    await sendReaction(sock, message, '❌');
    return reply('❌ مقدرتش أعيد إرسال الوسائط. جرّب تبعتها للبوت مرة تانية.');
  }
}

module.exports = { command: '#status', aliases: [], ownerOnly: true, handler };
