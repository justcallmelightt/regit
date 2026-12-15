import type { Identity } from '../lib/personal-recap';

export const palettes: Record<Identity['id'], readonly [string, string, string]> = {
  steady: ['#183eea', '#fff', '#9db5ff'],
  explore: ['#ffe34c', '#141210', '#204aff'],
  focus: ['#101211', '#d9ff4a', '#97bb16'],
  return: ['#ff9dca', '#520c30', '#8f2354'],
  burst: ['#f43e22', '#fff7e3', '#741d12'],
  rhythm: ['#a8f3c6', '#0a3529', '#197755'],
  notes: ['#eeeae1', '#222019', '#6d695e'],
};

export function drawMotif(ctx: CanvasRenderingContext2D, id: Identity['id'], daily: number[]) {
  const [, ink, accent] = palettes[id];
  ctx.clearRect(0, 0, 720, 540);
  ctx.save();
  ctx.translate(360, 270);
  ctx.strokeStyle = accent;
  ctx.fillStyle = ink;
  ctx.lineWidth = 3;
  if (id === 'steady' || id === 'notes') {
    daily.forEach((count, index) => {
      ctx.globalAlpha = count ? .45 + Math.min(count, 10) / 20 : .12;
      ctx.fillRect(index % 23 * 25 - 284, Math.floor(index / 23) * 25 - 205, 20, 20);
    });
  } else if (id === 'rhythm') {
    for (let row = 0; row < 9; row++) {
      ctx.beginPath();
      for (let x = -330; x <= 330; x += 5) {
        const strength = daily.length ? Math.min(daily[Math.floor((x + 330) / 5) % daily.length], 20) : 0;
        const y = (row - 4) * 36 + Math.sin(x / 44 + row * .4) * (17 + strength * 1.4);
        if (x === -330) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (id === 'focus') {
    for (let i = 0; i < 15; i++) {
      ctx.rotate(.085);
      const size = 46 + i * 22;
      ctx.strokeRect(-size / 2, -size / 2, size, size);
    }
  } else if (id === 'return') {
    ctx.beginPath();
    for (let i = 0; i <= 640; i++) {
      const radius = i * .32;
      const angle = i * .047;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0 || i === 510) ctx.moveTo(x, y);
      else if (i < 475 || i > 510) ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const rays = id === 'burst' ? 40 : 16;
    for (let i = 0; i < rays; i++) {
      const intensity = Math.min(daily[i * 9] ?? 0, 20);
      ctx.rotate(Math.PI * 2 / rays);
      ctx.fillStyle = i % 3 === 0 ? accent : ink;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(155 + intensity * 4 + (i % 4) * 19, id === 'burst' ? 4 : 20);
      ctx.lineTo(id === 'burst' ? 76 : 190, 32);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export async function saveRecapPoster(recap: import('../lib/demo').Recap, identity: Identity, en: boolean, summary: boolean) {
  await document.fonts.ready;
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
  line(summary ? (en ? 'Your year in code' : '코드로 남긴 한 해') : (en ? identity.en : identity.ko), 407, 110);
  if (summary) {
    line(`${recap.total.toLocaleString(en ? 'en-US' : 'ko-KR')} ${en ? 'contributions' : '기여'}`, 1430, 74);
    line(`${recap.activeDays} ${en ? 'active days' : '활동일'}  /  ${recap.streak} ${en ? 'day streak' : '일 연속'}`, 1530, 44);
    line(en ? identity.en : identity.ko, 1640, 46);
  } else {
    line(identity.evidence[en ? 1 : 0], 1450, 43, 550);
  }
  line(recap.source === 'sample' ? (en ? 'SAMPLE DATA' : '샘플 데이터') : 'GitHub / Lightframe', 1810, 34);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG unavailable');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `regit-${recap.username}-${recap.year}-${summary ? 'recap' : identity.id}.png`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
