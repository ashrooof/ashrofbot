'use strict';

const fs = require('fs').promises;
const { findLink, downloadLink, isYtDlpMissing, MISSING_MSG, MAX_DOWNLOAD_BYTES } = require('../utils/linkMedia');
const { sendReaction, filepathTemp } = require('../utils/common');

async function handler(message, sock, reply, isGroup, body) {
  const jid = message.key.remoteJid;
  const link = findLink(body);
  if (!link) return reply('🎬 استخدم الأمر كده: #dashrof وبعده رابط فيديو عام من TikTok أو Instagram أو YouTube أو Facebook.');
  if (isYtDlpMissing()) return reply(MISSING_MSG);

  let file = null;
  try {
    await sendReaction(sock, message, '⏳');
    const downloaded = await downloadLink(link);
    file = downloaded.file;
    if (!downloaded.isVideo) return reply('❌ الرابط ده مش فيديو. ابعت رابط فيديو عام.');
    const stat = await fs.stat(file);
    if (stat.size > MAX_DOWNLOAD_BYTES) return reply('❌ حجم الفيديو أكبر من 50 ميجابايت.');

    await sock.sendMessage(jid, {
      video: await fs.readFile(file),
      mimetype: 'video/mp4',
      caption: '🎬 ASHROF BOT',
    }, { quoted: message });
    await sendReaction(sock, message, '✅');
  } catch (error) {
    await sendReaction(sock, message, '❌');
    if (error.userMsg) return reply(error.userMsg);
    return reply('❌ مقدرتش أنزّل الفيديو. اتأكد إن الرابط عام وجرب تاني.');
  } finally {
    if (file) await fs.unlink(file).catch(() => {});
  }
}

module.exports = { command: '#dashrof', aliases: [], handler };
