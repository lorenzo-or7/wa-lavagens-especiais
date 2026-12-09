// Pipeline de imagens da WA Lavagens Especiais.
// Lê os originais em assets-source/original (nunca alterados) e gera versões
// otimizadas em public/img. Placas de veículos são desfocadas nas cópias públicas.
// Uso: npm run images
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets-source/original/assets';
const OUT = 'public/img';
const Q = 78;

const ensure = (p) => mkdir(p, { recursive: true });

/** Desfoca retângulos (placas) e devolve um buffer PNG sem perdas para as etapas seguintes. */
async function redact(file, boxes) {
  let img = sharp(file);
  const meta = await img.metadata();
  const composites = [];
  for (const b of boxes) {
    const left = Math.max(0, b.x - 10);
    const top = Math.max(0, b.y - 10);
    const width = Math.min(meta.width - left, b.w + 20);
    const height = Math.min(meta.height - top, b.h + 20);
    const patch = await sharp(file)
      .extract({ left, top, width, height })
      // reduz a poucos pixels e desfoca forte: nenhum caractere permanece legível
      .resize(Math.max(2, Math.round(width / 40)), Math.max(2, Math.round(height / 40)))
      .resize(width, height, { kernel: 'cubic' })
      .blur(14)
      .toBuffer();
    composites.push({ input: patch, left, top });
  }
  if (composites.length) img = img.composite(composites);
  return img.png().toBuffer();
}

/** Gera variantes responsivas em WebP. */
async function variants(input, name, widths, { extract } = {}) {
  const base = sharp(input);
  const src = extract ? await base.extract(extract).png().toBuffer() : await base.png().toBuffer();
  const meta = await sharp(src).metadata();
  const out = [];
  for (const w of widths) {
    if (w > meta.width) continue;
    const file = `${name}-${w}.webp`;
    const info = await sharp(src).resize({ width: w }).webp({ quality: Q, effort: 6 }).toFile(path.join(OUT, file));
    out.push({ file, width: info.width, height: info.height });
  }
  // variante no tamanho nativo
  const full = `${name}-${meta.width}.webp`;
  if (!out.find((o) => o.width === meta.width)) {
    const info = await sharp(src).webp({ quality: Q, effort: 6 }).toFile(path.join(OUT, full));
    out.push({ file: full, width: info.width, height: info.height });
  }
  return { name, width: meta.width, height: meta.height, variants: out };
}

/** Remove o fundo preto da logo (alpha pelo canal máximo) preservando a geometria. */
async function logoTransparent(file, mode) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  // Máscara da gota: em cada linha, o intervalo entre o primeiro e o último pixel azul saturado.
  // Assim o reflexo branco dentro da gota é preservado e não confundido com as letras.
  const span = [];
  for (let y = 0; y < info.height; y++) {
    let lo = -1, hi = -1;
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx > 60 && (mx - mn) / mx > 0.45 && b > r + 50) { if (lo < 0) lo = x; hi = x; }
    }
    span.push([lo, hi]);
  }
  for (let i = 0, j = 0; i < data.length; i += 4, j += 4) {
    const px = (i / 4) % info.width, py = Math.floor(i / 4 / info.width);
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    // subtrai o fundo escuro (quase preto / azul-escuro) e normaliza
    const floor = 34;
    const a = Math.max(0, Math.min(255, ((max - floor) / (255 - floor)) * 255));
    const sat = max === 0 ? 0 : (max - min) / max;
    const [lo, hi] = span[py];
    const isDrop = (sat > 0.35 && b > r + 40) || (lo >= 0 && px >= lo - 2 && px <= hi + 2 && hi - lo < info.width * 0.2);
    let R, G, B;
    if (a < 1) { R = G = B = 0; }
    else if (isDrop) {
      // gota azul: mantém cor original (desfaz a pré-multiplicação pelo fundo)
      const k = 255 / Math.max(a, 1);
      R = Math.min(255, r * k); G = Math.min(255, g * k); B = Math.min(255, b * k);
    } else if (mode === 'dark-letters') {
      // letras recoloridas no preto-azulado da marca para fundos claros
      R = 8; G = 15; B = 30;
    } else {
      R = 245; G = 247; B = 250;
    }
    out[j] = R; out[j + 1] = G; out[j + 2] = B; out[j + 3] = isDrop ? Math.max(a, 0) : a;
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer();
}

async function main() {
  await ensure(OUT);
  const manifest = {};

  // ——— Fotografias ———
  const bmw = await redact(`${SRC}/fotos/01-bmw-fachada.webp`, [{ x: 0, y: 1090, w: 82, h: 104 }]);
  manifest.bmw = await variants(bmw, 'bmw-fachada', [640, 960]);

  const entrada = await redact(`${SRC}/fotos/02-entrada-loja.webp`, [
    { x: 1046, y: 484, w: 34, h: 14 },
    { x: 1103, y: 452, w: 20, h: 12 },
    { x: 1145, y: 436, w: 18, h: 12 },
    { x: 1240, y: 428, w: 26, h: 10 },
    { x: 1372, y: 512, w: 40, h: 16 },
  ]);
  manifest.entrada = await variants(entrada, 'entrada-loja', [800, 1280, 1600]);

  manifest.produtos = await variants(`${SRC}/fotos/03-produtos-h7-motor.webp`, 'produtos-motor', [640, 960]);

  const vw = await redact(`${SRC}/fotos/04-volkswagen-cinza.webp`, [{ x: 22, y: 792, w: 158, h: 114 }]);
  manifest.vw = await variants(vw, 'volkswagen-cinza', [640, 960]);

  manifest.detalhamento = await variants(`${SRC}/fotos/05-detalhamento-motor.webp`, 'detalhamento-motor', [800, 1200]);
  manifest.ferrari = await variants(`${SRC}/fotos/06-ferrari-vermelha.webp`, 'ferrari-vermelha', [800, 1200]);
  manifest.ducati = await variants(`${SRC}/fotos/07-ducati-lavagem.webp`, 'ducati-lavagem', [640, 960]);
  manifest.interior = await variants(`${SRC}/fotos/08-interior-couro-vermelho.webp`, 'interior-couro', [640, 960]);

  // Recorte vertical (retrato) da Ferrari para o hero mobile, sem alterar conteúdo
  manifest.ferrariPortrait = await variants(`${SRC}/fotos/06-ferrari-vermelha.webp`, 'ferrari-retrato', [700], {
    extract: { left: 430, top: 0, width: 760, height: 1011 },
  });

  // ——— Comparativo de funilaria: divisão horizontal na linha 805 ———
  const comp = `${SRC}/antes-depois/01-funilaria-comparativo.webp`;
  manifest.antes = await variants(comp, 'funilaria-antes', [640], { extract: { left: 0, top: 0, width: 1090, height: 804 } });
  manifest.depois = await variants(comp, 'funilaria-etapa', [640], { extract: { left: 0, top: 808, width: 1090, height: 635 } });

  // ——— Identidade ———
  const logoH = `${SRC}/identidade/logo-wa-horizontal.webp`;
  const light = await logoTransparent(logoH, 'light-letters');
  const dark = await logoTransparent(logoH, 'dark-letters');
  const lm = await sharp(light).metadata();
  await sharp(light).resize({ height: 96 }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/logo-wa-claro.webp`);
  await sharp(dark).resize({ height: 96 }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/logo-wa-escuro.webp`);
  await sharp(light).resize({ height: 220 }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/logo-wa-claro-lg.webp`);
  manifest.logo = { width: lm.width, height: lm.height };

  // Favicon e ícones derivados da logo quadrada oficial
  const sq = `${SRC}/identidade/logo-wa-quadrada.webp`;
  await sharp(sq).resize(32).png().toFile('public/favicon-32.png');
  await sharp(sq).resize(180).png().toFile('public/apple-touch-icon.png');
  await sharp(sq).resize(512).png().toFile('public/icon-512.png');

  // Assinatura OR7: recorta apenas margens transparentes
  const sig = await sharp(`${SRC}/identidade/assinatura-or7.webp`).trim({ threshold: 1 }).png().toBuffer();
  const sm = await sharp(sig).metadata();
  await sharp(sig).resize({ width: 640 }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/assinatura-or7.webp`);
  manifest.assinatura = { width: 640, height: Math.round((sm.height / sm.width) * 640) };

  // Open Graph 1200×630 a partir da Ferrari (sem placa visível)
  await sharp(`${SRC}/fotos/06-ferrari-vermelha.webp`)
    .resize(1200, 630, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile('public/og-wa-lavagens.jpg');

  // Textura decorativa de água (gotas e escorridos), gerada por script: ilustrativa, não é fotografia
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let streaks = '', drops = '';
  for (let i = 0; i < 220; i++) {
    const x = (rnd() * 1400).toFixed(1), y = (rnd() * 900).toFixed(1);
    const len = 30 + rnd() * 220, w = (0.5 + rnd() * 1.3).toFixed(2), o = (0.08 + rnd() * 0.32).toFixed(2);
    const wob = (rnd() - 0.5) * 6;
    streaks += `<path d="M${x} ${y} q ${wob.toFixed(1)} ${(len / 2).toFixed(1)} 0 ${len.toFixed(1)}" stroke="url(#g)" stroke-width="${w}" stroke-opacity="${o}" fill="none" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < 900; i++) {
    const x = (rnd() * 1400).toFixed(1), y = (rnd() * 900).toFixed(1);
    const r = rnd() < 0.85 ? 0.6 + rnd() * 1.6 : 2 + rnd() * 3.2;
    const o = (0.18 + rnd() * 0.5).toFixed(2);
    drops += `<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="url(#d)" fill-opacity="${o}"/>`;
  }
  const waterSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
      <radialGradient id="d" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfe9ff" stop-opacity=".55"/><stop offset="1" stop-color="#cfe9ff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="#000"/>${streaks}${drops}
  </svg>`;
  await sharp(Buffer.from(waterSvg)).flatten({ background: '#000' }).webp({ quality: 70 }).toFile(`${OUT}/agua-decorativa.webp`);

  await writeFile('src/data/images.json', JSON.stringify(manifest, null, 2));
  console.log('Imagens geradas em', OUT);
}

main().catch((e) => { console.error(e); process.exit(1); });
