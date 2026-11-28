# ASHROF BOT ⚡

A WhatsApp bot for converting images and videos into stickers.

## Commands

- #ashrof: Converts images into static stickers and videos with audio into sound stickers.
- #info: Displays bot information and usage instructions.

## How to Use

1. Send an image or a video containing audio.
2. Reply to the media with #ashrof.
3. Wait for the sticker to be processed and sent.

You can also send a supported video link and use #ashrof.

## Limits

- Direct media size: 10 MB maximum.
- Direct video duration: 12 seconds maximum.
- Video link size: 50 MB maximum.
- Video link duration: 2 minutes maximum.

## Supported Link Platforms

- TikTok
- Facebook
- X (Twitter)

Link downloads require yt-dlp.

## Requirements

- Node.js 20 or later.
- FFmpeg.

## Installation and Startup

Run npm install, then bash start.sh.

Connect the bot to WhatsApp using the Pairing Code.

## Notes

- Images are converted into static stickers without audio.
- Videos containing audio are converted into sound stickers.
- Videos without audio are rejected. Silent stickers are not generated.
