import { isIOS } from '../lib/browser-handoff';
import type { Identity } from '../lib/personal-recap';

export const palettes: Record<Identity['id'], readonly [string, string, string]> = {
  steady: ['#183eea', '#fff', '#9db5ff'],
  explore: ['#ffe34c', '#141210', '#204aff'],
  focus: ['#101211', '#d9ff4a', '#97bb16'],
  burst: ['#f43e22', '#fff7e3', '#741d12'],
  world: ['#321650', '#fff0cc', '#d494ff'],
  stars: ['#ffe79b', '#251722', '#9b386a'],
  contributor: ['#c8efff', '#102d52', '#1762c4'],
  notes: ['#eeeae1', '#222019', '#6d695e'],
};

// Each tile keeps its own timing. Pausing the canvas clock freezes the pattern.
function recorderPulse(index: number, time: number) {
  const sample = (seed: number) => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const period = 3.4 + sample(index + 1) * 6.1;
  const cursor = time + sample(index + 409) * period;
  const cycle = Math.floor(cursor / period);
  const seed = index * 127 + cycle * 83;
  const duration = .42 + sample(seed + 8) * 1.13;
  const start = sample(seed + 17) * (period - duration);
  const progress = (cursor % period - start) / duration;
  return progress > 0 && progress < 1 ? Math.sin(progress * Math.PI) ** 1.4 : 0;
}

export function drawMotif(ctx: CanvasRenderingContext2D, id: Identity['id'], daily: number[], time?: number, light?: { x: number; y: number; strength: number; startedAt: number }, miniature = false) {
  const wave = (offset: number, speed: number) => time === undefined ? 0 : Math.sin(time * speed + offset);
  const ink = miniature ? 'white' : palettes[id][1];
  const accent = miniature ? 'white' : palettes[id][2];
  ctx.clearRect(0, 0, 720, 540);
  ctx.save();
  ctx.translate(360, 270);
  ctx.strokeStyle = accent;
  ctx.fillStyle = ink;
  ctx.lineWidth = miniature ? 14 : 3;
  if (id === 'steady') {
    for (let index = 0; index < 22; index++) {
      const column = (index * 7 + 2) % 22;
      const row = (index * 11 + 3) % 14;
      if ((row + 1) * 23 + column + 1 >= daily.length) continue;
      const pulse = time === undefined ? 0 : recorderPulse(400 + index, time);
      ctx.globalAlpha = .34 + pulse * .16;
      ctx.fillRect(column * 25 - 264, row * 25 - 185, 5, 5);
    }
    daily.forEach((count, index) => {
      const x = index % 23 * 25 - 284;
      const y = Math.floor(index / 23) * 25 - 205;
      const baseline = count ? .31 + Math.min(count, 10) * .041 : .13;
      const pulse = time === undefined ? 0 : recorderPulse(index, time);
      const canTurnWhite = index % 5 === 0;
      const peakOpacity = canTurnWhite ? 1 : .86;
      const opacity = baseline + (peakOpacity - baseline) * Math.min(1, pulse / .87);
      const distance = light ? Math.hypot(x + 370 - light.x, y + 280 - light.y) : Infinity;
      const travelTime = Math.min(.9, distance / 1650);
      const age = (time ?? 0) - (light?.startedAt ?? 0) - travelTime;
      const progress = Math.max(0, Math.min(1, age / .48));
      const arrival = progress * progress * (3 - 2 * progress);
      const grain = .25 + ((index * 61) % 97) / 180;
      const glow = arrival * grain * (light?.strength ?? 0);
      ctx.globalAlpha = opacity + (1 - opacity) * glow;
      ctx.fillRect(x, y, 20, 20);
    });
  } else if (id === 'notes') {
    daily.forEach((count, index) => {
      ctx.globalAlpha = count ? .45 + Math.min(count, 10) / 20 : .12;
      ctx.fillRect(index % 23 * 25 - 284, Math.floor(index / 23) * 25 - 205, 20, 20);
    });
  } else if (id === 'stars' || id === 'world') {
    for (let n = 0; n < 7; n++) {
      ctx.save();
      ctx.rotate(.18 * (n + 1) + wave(n * .48, 1.45) * .11);
      const size = 42 + n * 27 + wave(-n * .55, 2.15) * 12;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * .14, -size * .14, size, 0);
      ctx.quadraticCurveTo(size * .14, size * .14, 0, size);
      ctx.quadraticCurveTo(-size * .14, size * .14, -size, 0);
      ctx.quadraticCurveTo(-size * .14, -size * .14, 0, -size);
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'contributor') {
    for (let row = 0; row < 9; row++) {
      const y = (row - 4) * 41;
      ctx.beginPath();
      ctx.moveTo(-285, y);
      ctx.bezierCurveTo(-105, y, 105, -y, 285, -y);
      ctx.stroke();
      for (const [x, end] of [[-285, y], [285, -y]]) {
        ctx.beginPath();
        ctx.arc(x, end, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (time !== undefined) {
        const progress = (time * .23 + row * .12) % 1;
        const inverse = 1 - progress;
        const x = -285 * inverse ** 3 - 315 * inverse ** 2 * progress
          + 315 * inverse * progress ** 2 + 285 * progress ** 3;
        const pulseY = y * (inverse ** 3 + 3 * inverse ** 2 * progress
          - 3 * inverse * progress ** 2 - progress ** 3);
        ctx.globalAlpha = Math.sin(Math.PI * progress);
        ctx.beginPath();
        ctx.arc(x, pulseY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  } else if (id === 'focus') {
    for (let i = 0; i < 15; i++) {
      ctx.save();
      ctx.rotate(.085 * (i + 1) + wave(-i * .41, 1.65) * .15);
      const size = 46 + i * 22 + wave(-i * .41, 1.65) * 13;
      ctx.strokeRect(-size / 2, -size / 2, size, size);
      ctx.restore();
    }
  } else {
    const rays = id === 'burst' ? 40 : 16;
    for (let i = 0; i < rays; i++) {
      const intensity = Math.min(daily[i * 9] ?? 0, 20);
      ctx.save();
      ctx.rotate(Math.PI * 2 * (i + 1) / rays + wave(i * .5, 1.35) * .08);
      ctx.fillStyle = i % 3 === 0 ? accent : ink;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(155 + intensity * 4 + (i % 4) * 19 + wave(-i * .43, id === 'burst' ? 3 : 1.6) * (id === 'burst' ? 34 : 21), id === 'burst' ? 4 : 20);
      ctx.lineTo(id === 'burst' ? 76 : 190, 32);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

// The font is split by character range, so load the ranges a canvas needs before drawing.
export async function loadPosterFont(text: string) {
  await document.fonts.load('700 40px Pretendard', text);
}

export async function saveRecapPoster(recap: import('../lib/demo').Recap, identity: Identity, en: boolean) {
  await loadPosterFont(`re:git ${recap.year} / @${recap.username} ${en ? identity.en : identity.ko} ${identity.evidence[en ? 1 : 0]} 샘플 데이터 SAMPLE DATA GitHub / Lightframe`);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const [paper, ink] = palettes[identity.id];
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1920);
  const art = document.createElement('canvas');
  art.width = 720;
  art.height = 540;
  const artContext = art.getContext('2d');
  if (artContext) {
    drawMotif(artContext, identity.id, recap.daily);
    ctx.drawImage(art, 24, 510, 1032, 774);
  }
  ctx.fillStyle = ink;
  const line = (value: string, y: number, size: number, weight = 700) => {
    ctx.font = `${weight} ${size}px Pretendard, sans-serif`;
    const width = ctx.measureText(value).width;
    if (width > 930) ctx.font = `${weight} ${Math.floor(size * 930 / width)}px Pretendard, sans-serif`;
    ctx.fillText(value, 74, y);
  };
  line('re:git', 126, 58);
  line(`${recap.year} / @${recap.username}`, 252, 35, 600);
  line(en ? identity.en : identity.ko, 407, 110);
  line(identity.evidence[en ? 1 : 0], 1450, 43, 550);
  line(recap.source === 'sample' ? (en ? 'SAMPLE DATA' : '샘플 데이터') : 'GitHub / Lightframe', 1810, 34);
  await saveCanvas(canvas, `regit-${recap.username}-${recap.year}-${identity.id}.png`);
}

export async function saveCanvas(canvas: HTMLCanvasElement, filename: string) {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG unavailable');
  // On iPhone and iPad a download lands in Files. The share sheet can save straight to Photos.
  const files = [new File([blob], filename, {type: 'image/png'})];
  if (isIOS(navigator.userAgent, navigator.maxTouchPoints) && navigator.canShare?.({files})) {
    try {
      await navigator.share({files});
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
