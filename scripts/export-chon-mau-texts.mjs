// Xuất các câu đọc của chon-mau.html (màu × kiểu câu hỏi + công thức pha màu) cho VieNeu-TTS.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'games/chon-mau.html'), 'utf8');

// Lấy id + spoken của COLORS và MIX_RECIPES trực tiếp từ file game để không lệch dữ liệu.
const colors = {};
for (const m of html.matchAll(/id:\s*'([a-z]+)',\s*name:\s*'[^']*',\s*spoken:\s*'([^']*)'/g)) colors[m[1]] = m[2];
const recipes = [...html.matchAll(/\{\s*a:\s*'([a-z]+)',\s*b:\s*'([a-z]+)',\s*result:\s*'([a-z]+)'\s*\}/g)];

export function speechSlug(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const texts = new Set();
for (const spoken of Object.values(colors)) {
  for (const prefix of ['Con tìm ô màu ', 'Con tìm đồ vật màu ', 'Con tìm hình vẽ màu ']) texts.add(`${prefix}${spoken} nhé!`);
}
for (const [, a, b] of recipes) {
  texts.add(`${cap(colors[a])} pha với ${colors[b]} ra màu gì?`);
  texts.add(`${cap(colors[b])} pha với ${colors[a]} ra màu gì?`);
}

const items = [...texts].map((text) => ({ key: speechSlug(text), text }));
const outDir = path.join(root, '.tmp-audio');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'chon-mau-texts.json'), JSON.stringify(items, null, 2), 'utf8');
console.log(`colors=${Object.keys(colors).length} recipes=${recipes.length} texts=${items.length}`);
