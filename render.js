import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FPS = 60;
const WIDTH = 1080;
const HEIGHT = 1920;

const timeline = JSON.parse(fs.readFileSync(path.resolve('src/timeline.json'), 'utf-8'));
const totalFrames = Math.ceil(timeline.duration * FPS);

console.log(`Rendering ${totalFrames} frames (${timeline.duration}s @ ${FPS}fps)...`);

const previewServer = spawn('npx', ['vite', 'preview', '--port', '4173', '--host', '127.0.0.1'], {
  stdio: 'ignore',
  detached: false,
});

await new Promise((r) => setTimeout(r, 2000));

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const page = await browser.newPage({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1,
});

await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
await page.evaluate(() => {
  const hud = document.getElementById('preview-hud');
  if (hud) hud.classList.add('hidden');
  const showBtn = document.getElementById('btn-show-hud');
  if (showBtn) showBtn.classList.add('hidden');
});

const ffmpeg = spawn(
  'ffmpeg',
  [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-r', String(FPS),
    '-i', '-',
    '-i', 'voiceover.mp3',
    '-c:v', 'libx264',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    'final_3d_explainer.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] }
);

for (let frame = 0; frame < totalFrames; frame++) {
  const t = frame / FPS;
  await page.evaluate((sec) => {
    window.seekTo(sec);
  }, t);

  const buf = await page.screenshot({ type: 'png' });
  const ok = ffmpeg.stdin.write(buf);
  if (!ok) {
    await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
  }

  if (frame % 120 === 0 || frame === totalFrames - 1) {
    const pct = (((frame + 1) / totalFrames) * 100).toFixed(1);
    console.log(`Progress: ${frame + 1}/${totalFrames} (${pct}%)`);
  }
}

ffmpeg.stdin.end();
await new Promise((resolve, reject) => {
  ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
});

await browser.close();
previewServer.kill();
console.log('Done! Saved final_3d_explainer.mp4');
