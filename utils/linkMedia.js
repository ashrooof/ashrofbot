'use strict';

// Descarga el video/imagen de un link (TikTok, Facebook, X)
// con yt-dlp y calcula el recorte para que el sticker quede centrado.

const { execFile } = require('child_process');
const { existsSync } = require('fs');
const path = require('path');
const { filepathTemp } = require('./common');
const { resolveFfmpegPath } = require('./ffmpegBin');
const { execFfmpeg } = require('./ffmpegQueue');

const URL_RE = /https?:\/\/[^\s<>"“”]+/i;
const MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024;
const MAX_DOWNLOAD = '50M';
const DOWNLOAD_TIMEOUT_MS = 90 * 1000;
const CROPDETECT_TIMEOUT_MS = 30 * 1000;
const BORDER_MIN_PX = 8; // menos que esto no cuenta como borde
const TOP_BIAS = 0.2; // 0 = pegado arriba, 0.5 = centro exacto
const ALLOWED_HOSTS = [
  'tiktok.com',
  'facebook.com', 'fb.com', 'fb.watch',
  'x.com', 'twitter.com',
];
const VIDEO_ALLOWED_HOSTS = [
  'tiktok.com',
  'instagram.com',
  'youtube.com', 'youtu.be',
  'facebook.com', 'fb.com', 'fb.watch',
];
const SITES_TEXT = 'TikTok, Facebook o X';
const VIDEO_SITES_TEXT = 'TikTok, Instagram, YouTube o Facebook';
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp']);
const MISSING_MSG = '⚠️ تحميل الروابط مش متاح حاليًا، محتاجين نثبت أداة yt-dlp.';
let ytDlpMissing = false;

function isYtDlpMissing() {
  return ytDlpMissing;
}

/** Ruta de yt-dlp: YTDLP_PATH, bin/yt-dlp del proyecto o el del sistema. */
function ytDlpPath() {
  if (process.env.YTDLP_PATH) return process.env.YTDLP_PATH;
  const local = path.join(__dirname, '..', 'bin', 'yt-dlp');
  return existsSync(local) ? local : 'yt-dlp';
}

execFile(ytDlpPath(), ['--version'], { timeout: 30 * 1000 }, (err) => {
  if (err?.code === 'ENOENT') ytDlpMissing = true;
});

function isAllowedLink(url, allowedHosts = ALLOWED_HOSTS) {
  let host;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  return allowedHosts.some((d) => host === d || host.endsWith(`.${d}`));
}

/** Primer link http(s) del texto, o null. */
function findLink(text) {
  const m = String(text || '').match(URL_RE);
  return m ? m[0] : null;
}

/**
 * Quita el link y la palabra "completo" del mensaje.
 * @returns {{ body: string, full: boolean }} body limpio (sigue empezando por el comando) y si pidió el video completo
 */
function parseLinkBody(text) {
  const noLink = String(text || '').replace(URL_RE, ' ');
  const full = /(^|\s)completo(\s|$)/i.test(noLink);
  const body = noLink.replace(/(^|\s)completo(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim();
  return { body, full };
}

function run(runner, bin, args, timeout) {
  return new Promise((resolve, reject) => {
    runner(bin, args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        err.stderr = String(stderr || '');
        return reject(err);
      }
      resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
  });
}

function downloadError(err, sitesText = SITES_TEXT) {
  const msg = `${err.stderr || ''} ${err.message || ''}`.toLowerCase();
  const e = new Error(`yt-dlp: ${(err.stderr || err.message || '').trim().slice(-300)}`);
  if (err.code === 'ENOENT') {
    ytDlpMissing = true;
    e.userMsg = MISSING_MSG;
  }
  else if (err.killed) e.userMsg = '⏳ تحميل الرابط أخد وقت طويل، جرّب رابط تاني.';
  else if (msg.includes('max-filesize') || msg.includes('larger than max')) e.userMsg = '❌ حجم الفيديو أكبر من 50 ميجابايت.';
  else if (msg.includes('private') || msg.includes('login') || msg.includes('cookies')) e.userMsg = '🔒 الفيديو ده خاص أو محتاج تسجيل دخول، جرّب فيديو عام.';
  else if (msg.includes('unsupported url')) e.userMsg = `❌ مش قادر أتعرف على الرابط ده. الروابط المدعومة: ${sitesText}.`;
  else e.userMsg = '❌ مقدرتش أحمل الفيديو من الرابط، اتأكد إنه عام وجرب تاني.';
  return e;
}

/**
 * Descarga el link a un archivo temporal.
 * @returns {Promise<{ file: string, isVideo: boolean }>}
 */
async function downloadLink(url, allowedHosts = ALLOWED_HOSTS) {
  const sitesText = allowedHosts === VIDEO_ALLOWED_HOSTS ? VIDEO_SITES_TEXT : SITES_TEXT;
  if (!/^https?:\/\//i.test(url)) throw Object.assign(new Error('link inválido'), { userMsg: '❌ الرابط ده غير صحيح.' });
  if (!isAllowedLink(url, allowedHosts)) {
    throw Object.assign(new Error(`sitio no permitido: ${url}`), { userMsg: `❌ الموقع ده مش مدعوم. استخدم ${sitesText}.` });
  }
  const base = filepathTemp('stk_link', '');
  const args = [
    '--no-playlist', '--no-warnings', '--no-progress',
    '-f', 'b', '-S', 'res:540',
    '-N', '4',
    '--max-filesize', MAX_DOWNLOAD,
    '--ffmpeg-location', resolveFfmpegPath(),
    '-o', `${base}.%(ext)s`,
    '--print', 'after_move:filepath', '--no-simulate',
    '--', url,
  ];
  let out;
  try {
    out = await run(execFile, ytDlpPath(), args, DOWNLOAD_TIMEOUT_MS);
  } catch (err) {
    throw downloadError(err, sitesText);
  }
  const file = out.stdout.trim().split('\n').pop()?.trim();
  if (!file) {
    throw Object.assign(new Error('yt-dlp no bajó el archivo (más grande que --max-filesize)'), { userMsg: '❌ حجم الفيديو أكبر من 50 ميجابايت.' });
  }
  if (!existsSync(file)) {
    throw Object.assign(new Error('yt-dlp no dejó archivo'), { userMsg: '❌ مقدرتش أحمل الفيديو من الرابط.' });
  }
  const ext = path.extname(file).slice(1).toLowerCase();
  return { file, isVideo: !IMAGE_EXTS.has(ext) };
}

/**
 * Detecta bordes negros/barras con cropdetect sobre los primeros segundos.
 * @returns {Promise<string|null>} filtro "crop=w:h:x:y" o null si no hay bordes
 */
async function detectBorders(file) {
  try {
    const { stderr } = await run(execFfmpeg, resolveFfmpegPath(), [
      '-hide_banner', '-t', '4', '-i', file, '-vf', 'cropdetect=limit=24:round=2:reset=0', '-an', '-f', 'null', '-',
    ], CROPDETECT_TIMEOUT_MS);
    const all = [...stderr.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
    if (!all.length) return null;
    const [, w, h, x, y] = all[all.length - 1].map(Number);
    if (w < 32 || h < 32) return null; // video casi todo negro: mejor no recortar
    const src = stderr.match(/Video:.*?(\d{2,5})x(\d{2,5})/);
    if (src && Number(src[1]) - w <= BORDER_MIN_PX && Number(src[2]) - h <= BORDER_MIN_PX) return null; // sin bordes reales
    return `crop=${w}:${h}:${x}:${y}`;
  } catch {
    return null;
  }
}

/**
 * Filtro previo al escalado del sticker: quita bordes y, salvo que pidan "completo",
 * recorta un cuadrado. En videos horizontales queda centrado; en verticales se carga
 * hacia arriba (TOP_BIAS) porque ahí suelen ir las caras.
 */
async function buildLinkFilter(file, full) {
  const parts = [];
  const borders = await detectBorders(file);
  if (borders) parts.push(borders);
  if (!full) parts.push(`crop='min(iw,ih)':'min(iw,ih)':'(iw-ow)/2':'(ih-oh)*${TOP_BIAS}'`);
  return parts.join(',') || null;
}

module.exports = { findLink, isAllowedLink, parseLinkBody, downloadLink, buildLinkFilter, isYtDlpMissing, MISSING_MSG, MAX_DOWNLOAD_BYTES, VIDEO_ALLOWED_HOSTS };
