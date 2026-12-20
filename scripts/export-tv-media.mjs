import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { SEED_MENU_ITEMS } from '../src/data/seedMenu.js';
import { splitKwanzaParts } from '../src/lib/formatters.js';
import {
  buildGridSlides,
  CATEGORY_ACCENTS,
  FESTIVE_PALETTE,
  getCinemaPalette,
} from '../src/lib/tvThemes.js';

const ROOT_DIR = process.cwd();
const EXPORTS_DIR = path.join(ROOT_DIR, 'exports');
const SPEC_PATH = path.join(EXPORTS_DIR, '.menu_render_spec.json');

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
    }
  }
  return out;
}

async function fetchAvailableItems() {
  const env = loadEnvFile();
  const url = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

  if (
    url &&
    key &&
    !url.includes('seu-projeto.supabase.co') &&
    !key.includes('sua-chave-publica') &&
    !process.argv.includes('--offline')
  ) {
    try {
      const supabase = createClient(url, key);
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('disponivel', true)
        .order('categoria', { ascending: true })
        .order('nome', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        console.log(`✓ Cardápio carregado do Supabase (${data.length} itens disponíveis).`);
        return data;
      }
      if (error) {
        console.warn(`Aviso Supabase (${error.message}) — a usar cardápio local.`);
      }
    } catch (err) {
      console.warn(`Aviso ligação Supabase (${err.message}) — a usar cardápio local.`);
    }
  }

  const localItems = SEED_MENU_ITEMS.filter((item) => item.disponivel);
  console.log(`✓ Cardápio carregado localmente (${localItems.length} itens disponíveis).`);
  return localItems;
}

async function resolveImagePath(imagemUrl, cacheDir, index) {
  if (!imagemUrl) return null;

  if (imagemUrl.startsWith('/')) {
    const localPath = path.join(ROOT_DIR, 'public', imagemUrl);
    return fs.existsSync(localPath) ? localPath : null;
  }

  const dataMatch = imagemUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (dataMatch) {
    try {
      const ext = dataMatch[1].toLowerCase() === 'jpeg' ? 'jpg' : dataMatch[1].toLowerCase();
      const target = path.join(cacheDir, `inline-${index}.${ext}`);
      fs.writeFileSync(target, Buffer.from(dataMatch[2], 'base64'));
      return target;
    } catch {
      return null;
    }
  }

  if (/^https?:\/\//i.test(imagemUrl)) {
    try {
      const res = await fetch(imagemUrl);
      if (!res.ok) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      const extMatch = imagemUrl.match(/\.(jpg|jpeg|png|webp)(\?|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const target = path.join(cacheDir, `remote-${index}.${ext}`);
      fs.writeFileSync(target, buf);
      return target;
    } catch {
      return null;
    }
  }

  return null;
}

async function main() {
  const includeFestive = !process.argv.includes('--no-festive');
  const gifOnly = process.argv.includes('--gif-only');
  const mp4Only = process.argv.includes('--mp4-only');

  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  const cacheDir = path.join(EXPORTS_DIR, '.cache');
  fs.mkdirSync(cacheDir, { recursive: true });

  const items = await fetchAvailableItems();
  const pratoDoDia = items.find((i) => i.prato_do_dia && i.disponivel) || null;
  const gridSlides = buildGridSlides(items, [], pratoDoDia);

  if (gridSlides.length === 0) {
    throw new Error('Nenhum item disponível para gerar o menu.');
  }

  const pages = [];
  let remoteIdx = 0;

  for (const slide of gridSlides) {
    const palette = getCinemaPalette(slide.leadCategory);
    const enrichedItems = [];

    for (const item of slide.items) {
      remoteIdx += 1;
      const localImg = await resolveImagePath(item.imagem_url, cacheDir, remoteIdx);
      const accent = CATEGORY_ACCENTS[item.categoria] || { dotHex: '#F59E0B' };
      enrichedItems.push({
        id: item.id,
        nome: item.nome,
        categoria: item.categoria,
        preco: item.preco,
        priceParts: splitKwanzaParts(item.preco),
        prato_do_dia: Boolean(item.prato_do_dia),
        imagePath: localImg,
        dotHex: accent.dotHex,
      });
    }

    pages.push({
      id: slide.id,
      pageIndex: slide.pageIndex,
      totalPages: slide.totalPages,
      leadCategory: slide.leadCategory,
      palette,
      items: enrichedItems,
    });
  }

  const festiveBgPath = path.join(ROOT_DIR, 'public', 'images', 'natal-boas-festas.jpg');

  const spec = {
    rootDir: ROOT_DIR,
    exportsDir: EXPORTS_DIR,
    mp4Path: path.join(EXPORTS_DIR, 'menu-grelha-4ef-tv-led.mp4'),
    gifPath: path.join(EXPORTS_DIR, 'menu-grelha-4ef-tv-led.gif'),
    includeFestive: includeFestive && fs.existsSync(festiveBgPath),
    festiveBgPath: fs.existsSync(festiveBgPath) ? festiveBgPath : null,
    festivePalette: FESTIVE_PALETTE,
    generateMp4: !gifOnly,
    generateGif: !mp4Only,
    pages,
  };

  fs.writeFileSync(SPEC_PATH, JSON.stringify(spec, null, 2));

  try {
    console.log(
      `▶ A renderizar ${pages.length} páginas 3×3${
        spec.includeFestive ? ' + ecrã de Natal & Boas Festas' : ''
      }...`
    );
    execFileSync('python3', [path.join(ROOT_DIR, 'scripts', 'render_tv_video.py'), SPEC_PATH], {
      stdio: 'inherit',
    });
  } finally {
    if (fs.existsSync(SPEC_PATH)) fs.unlinkSync(SPEC_PATH);
    if (fs.existsSync(cacheDir)) fs.rmSync(cacheDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Erro ao exportar mídia para TV LED:', err);
  process.exit(1);
});
