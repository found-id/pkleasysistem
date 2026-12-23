// Membuat public/aset/ikon.svg dari ikon.txt. Pakai: node ikon.mjs <folder lucide-static/icons>
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const d = path.dirname(fileURLToPath(import.meta.url)), L = process.argv[2]; let o = '<svg xmlns="http://www.w3.org/2000/svg">';
for (const x of fs.readFileSync(d + '/ikon.txt', 'utf8').trim().split(/\s+/)) { const [f, n] = x.split(':'); const p = `${L}/${f}.svg`; if (!fs.existsSync(p)) { console.log('tak ada', f); continue; }
  const s = fs.readFileSync(p, 'utf8').replace(/<!--.*?-->/gs, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace('</svg>', '').replace(/\s+/g, ' ').trim(); for (const id of f === 'book-open' ? [f, 'book'] : [n || f]) o += `<symbol id="${id}" viewBox="0 0 24 24">${s}</symbol>`; }
fs.writeFileSync(d + '/../../public/aset/ikon.svg', o + '</svg>');
