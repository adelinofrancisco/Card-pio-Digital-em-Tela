import { MENU_CATEGORIES } from './formatters.js';

/**
 * Temas de cores atraentes e sólidas (sem degradês) para o ecrã de TV do restaurante.
 */
export const TV_THEMES = {
  esmeralda: {
    id: 'esmeralda',
    name: 'Esmeralda & Coral',
    description: 'Verde vibrante (#009B55), coral apetitoso (#F04E23) e branco nítido — estilo padrão do restaurante',
    swatch: ['#009B55', '#F04E23', '#FFFFFF'],
    isLight: false,
    flat: false,
    stageStyle: {
      backgroundColor: '#009B55',
    },
    textPrimary: 'text-white',
    textSecondary: 'text-white/95',
    textMuted: 'text-white/80',
    headerBg: 'bg-[#007D44] border-white/20',
    panelBg: 'bg-[#008649] border-white/25 shadow-[0_20px_50px_rgba(0,0,0,0.28)]',
    cardBg: 'bg-[#007640] border-white/20 hover:border-[#FFC93C]',
    cardActiveBg:
      'bg-[#006134] border-[#FFC93C] shadow-[0_0_24px_rgba(255,201,60,0.25)] ring-2 ring-[#FFC93C]/50',
    pricePill: 'bg-[#F04E23] text-white border-white shadow-md',
    pricePillActive: 'bg-[#FFB703] text-[#2B0A07] border-white shadow-lg',
    accentBadge: 'bg-[#F04E23] text-white',
    footerBg: 'bg-[#007740] border-white/20',
    controlBg: 'bg-[#00703C] border-white/25 text-white hover:bg-[#005E32]',
    cinemaStripPriceActive: 'text-[#FFC93C]',
  },

  bistro: {
    id: 'bistro',
    name: 'Brasa & Açafrão',
    description: 'Vermelho paprika, dourado açafrão e mogno sólido — vibrante e apetitoso',
    swatch: ['#1E0B09', '#E5383B', '#FBBF24'],
    isLight: false,
    flat: false,
    stageStyle: {
      backgroundColor: '#1E0B09',
    },
    textPrimary: 'text-[#FFF9F2]',
    textSecondary: 'text-[#EBD6C3]',
    textMuted: 'text-[#C8A891]',
    headerBg: 'bg-[#170807] border-amber-400/20',
    panelBg: 'bg-[#2A110E] border-amber-400/25 shadow-[0_20px_50px_rgba(0,0,0,0.45)]',
    cardBg: 'bg-[#361612] border-amber-200/15 hover:border-amber-400/55',
    cardActiveBg:
      'bg-[#4A1C16] border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.2)] ring-2 ring-amber-400/40',
    pricePill: 'bg-[#FFF5E4] text-[#9A1B14] border-amber-300 shadow-sm',
    pricePillActive: 'bg-[#FBBF24] text-[#2B0A07] border-amber-200 shadow-md',
    accentBadge: 'bg-[#E5383B] text-white',
    footerBg: 'bg-[#150706] border-amber-400/20',
    controlBg: 'bg-[#351512] border-amber-400/25 text-amber-100 hover:bg-[#491d18]',
    cinemaStripPriceActive: 'text-amber-300',
  },

  tropical: {
    id: 'tropical',
    name: 'Tropical & Esmeralda',
    description: 'Verde sólido de ervas aromáticas, manga dourada e coral vibrante',
    swatch: ['#071E17', '#10B981', '#F59E0B'],
    isLight: false,
    flat: false,
    stageStyle: {
      backgroundColor: '#071E17',
    },
    textPrimary: 'text-[#F4FBF8]',
    textSecondary: 'text-[#CDE6DB]',
    textMuted: 'text-[#96C2B0]',
    headerBg: 'bg-[#061812] border-emerald-400/20',
    panelBg: 'bg-[#0C291F] border-emerald-400/25 shadow-[0_20px_50px_rgba(0,0,0,0.45)]',
    cardBg: 'bg-[#113528] border-emerald-200/15 hover:border-amber-400/55',
    cardActiveBg:
      'bg-[#174635] border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.2)] ring-2 ring-amber-400/40',
    pricePill: 'bg-[#FFF9ED] text-[#0D4A36] border-emerald-200 shadow-sm',
    pricePillActive: 'bg-[#FBBF24] text-[#0B291E] border-amber-200 shadow-md',
    accentBadge: 'bg-[#F43F5E] text-white',
    footerBg: 'bg-[#05140F] border-emerald-400/20',
    controlBg: 'bg-[#103326] border-emerald-400/25 text-emerald-100 hover:bg-[#174635]',
    cinemaStripPriceActive: 'text-amber-300',
  },

  creme: {
    id: 'creme',
    name: 'Creme Gourmet',
    description: 'Fundo claro marfim luminoso com terracota e dourado — ideal para salas com muita luz',
    swatch: ['#FCF3E4', '#D9381E', '#D97706'],
    isLight: true,
    flat: false,
    stageStyle: {
      backgroundColor: '#FCF3E4',
    },
    textPrimary: 'text-[#28110B]',
    textSecondary: 'text-[#5C2E20]',
    textMuted: 'text-[#8A5644]',
    headerBg: 'bg-white/95 border-amber-900/12',
    panelBg: 'bg-white border-amber-900/12 shadow-[0_18px_42px_rgba(95,45,20,0.1)]',
    cardBg: 'bg-[#FFF9F0] border-amber-900/12 hover:border-[#D9381E]/50 shadow-sm',
    cardActiveBg:
      'bg-[#FFF0D8] border-[#D9381E] shadow-[0_10px_24px_rgba(217,56,30,0.14)] ring-2 ring-[#D9381E]/25',
    pricePill: 'bg-[#2B100A] text-[#FFD98E] border-[#4B1D13] shadow-sm',
    pricePillActive: 'bg-[#D9381E] text-white border-red-400 shadow-md',
    accentBadge: 'bg-[#D9381E] text-white',
    footerBg: 'bg-white/95 border-amber-900/12',
    controlBg: 'bg-white border-amber-900/15 text-[#3B1810] hover:bg-amber-50',
    cinemaStripPriceActive: 'text-[#C83228]',
  },
};

/**
 * Cores sólidas (sem degradês) do Modo Cinema — estilo "Digital Menu Board" de restaurantes.
 * Cada categoria tem um fundo chapado vibrante, etiqueta de preço com contorno branco e selo.
 */
export const CINEMA_PALETTES = {
  'Prato do Dia': {
    bg: '#C8102E',
    pill: '#FFB703',
    pillText: '#3A0A0A',
    sticker: '#FFB703',
    stickerText: '#3A0A0A',
    logo: '#FFD166',
  },
  'Pratos Principais': {
    bg: '#009B55',
    pill: '#F04E23',
    pillText: '#FFFFFF',
    sticker: '#FFFFFF',
    stickerText: '#007E44',
    logo: '#FFC93C',
  },
  'Pequeno Almoço': {
    bg: '#E57A00',
    pill: '#C8102E',
    pillText: '#FFFFFF',
    sticker: '#FFFFFF',
    stickerText: '#C25E00',
    logo: '#FFF3C4',
  },
  'Café & Chás': {
    bg: '#6F4126',
    pill: '#F59E0B',
    pillText: '#2B1608',
    sticker: '#FFF3E0',
    stickerText: '#6F4126',
    logo: '#FFC93C',
  },
  'Sumos Naturais': {
    bg: '#0F9D8A',
    pill: '#F04E23',
    pillText: '#FFFFFF',
    sticker: '#FFFFFF',
    stickerText: '#0F9D8A',
    logo: '#FFD166',
  },
  Aperitivos: {
    bg: '#D9481C',
    pill: '#FFB703',
    pillText: '#3A0A0A',
    sticker: '#FFFFFF',
    stickerText: '#B8380F',
    logo: '#FFE08A',
  },
  Sobremesas: {
    bg: '#B0306A',
    pill: '#FFB703',
    pillText: '#3A0A0A',
    sticker: '#FFFFFF',
    stickerText: '#B0306A',
    logo: '#FFD166',
  },
  Bebidas: {
    bg: '#1565C0',
    pill: '#F04E23',
    pillText: '#FFFFFF',
    sticker: '#FFFFFF',
    stickerText: '#1565C0',
    logo: '#FFC93C',
  },
  Diversos: {
    bg: '#4A2574',
    pill: '#FFC93C',
    pillText: '#24103B',
    sticker: '#FFFFFF',
    stickerText: '#4A2574',
    logo: '#FFC93C',
  },
};

export const FESTIVE_PALETTE = {
  bg: '#34070B',
  pill: '#FFD166',
  pillText: '#3A060B',
  sticker: '#FFFFFF',
  stickerText: '#8E0E1D',
  logo: '#FFD166',
};

export function getCinemaPalette(category) {
  if (category === 'Boas Festas') return FESTIVE_PALETTE;
  return CINEMA_PALETTES[category] || CINEMA_PALETTES['Pratos Principais'];
}

export const DEFAULT_CUSTOM_COLORS = {
  bg: '#009B55',
  pill: '#F04E23',
  sticker: '#FFFFFF',
};

/**
 * Normaliza uma cor hexadecimal para o formato #RRGGBB em maiúsculas.
 */
export function normalizeHexColor(value, fallback = '#009B55') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(trimmed)) {
    const expanded = trimmed
      .split('')
      .map((ch) => `${ch}${ch}`)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  return fallback;
}

/**
 * Garante que o objeto das 3 cores personalizáveis tem valores hex válidos.
 */
export function normalizeCustomColors(colors) {
  return {
    bg: normalizeHexColor(colors?.bg, DEFAULT_CUSTOM_COLORS.bg),
    pill: normalizeHexColor(colors?.pill, DEFAULT_CUSTOM_COLORS.pill),
    sticker: normalizeHexColor(colors?.sticker, DEFAULT_CUSTOM_COLORS.sticker),
  };
}

function getHexLuminance(hex) {
  const clean = normalizeHexColor(hex, '#000000').slice(1);
  const rgb = [0, 2, 4].map((offset) => {
    const c = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function getContrastRatio(hexA, hexB) {
  const lumA = getHexLuminance(hexA);
  const lumB = getHexLuminance(hexB);
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return (bright + 0.05) / (dark + 0.05);
}

/**
 * Constrói uma paleta completa com contraste legível a partir das 3 cores configuradas pelo utilizador.
 */
export function buildCustomPalette(colors) {
  const { bg, pill, sticker } = normalizeCustomColors(colors);
  const isLight = getHexLuminance(bg) > 0.42;
  const pillText = getHexLuminance(pill) > 0.42 ? '#24100B' : '#FFFFFF';

  let stickerText;
  if (getHexLuminance(sticker) > 0.42) {
    stickerText = !isLight && getContrastRatio(sticker, bg) >= 4.5 ? bg : '#24100B';
  } else {
    stickerText = '#FFFFFF';
  }

  return {
    bg,
    pill,
    pillText,
    sticker,
    stickerText,
    logo: isLight ? pill : '#FFC93C',
    isLight,
  };
}

/**
 * Escalas tipográficas proporcionais para TVs (preservam a proporção dos cartões sem quebrar a estrutura)
 */
export const TV_FONT_SCALES = {
  normal: {
    id: 'normal',
    label: 'Padrão',
    hint: '100%',
    titleScale: 1,
    gridTitleScale: 1,
    bodyScale: 1,
    priceScale: 1,
    gridPriceScale: 1,
    photoScale: 1,
    showcasePhotoHeight: '52%',
    festiveScale: 1,
  },
  medium: {
    id: 'medium',
    label: 'Médio',
    hint: '+12%',
    titleScale: 1.12,
    gridTitleScale: 1.11,
    bodyScale: 1.12,
    priceScale: 1.09,
    gridPriceScale: 1.08,
    photoScale: 0.95,
    showcasePhotoHeight: '49%',
    festiveScale: 1.07,
  },
  large: {
    id: 'large',
    label: 'Grande',
    hint: '+24%',
    titleScale: 1.24,
    gridTitleScale: 1.21,
    bodyScale: 1.22,
    priceScale: 1.18,
    gridPriceScale: 1.15,
    photoScale: 0.9,
    showcasePhotoHeight: '45%',
    festiveScale: 1.14,
  },
  xlarge: {
    id: 'xlarge',
    label: 'Extra',
    hint: '+34%',
    titleScale: 1.34,
    gridTitleScale: 1.3,
    bodyScale: 1.3,
    priceScale: 1.24,
    gridPriceScale: 1.2,
    photoScale: 0.86,
    showcasePhotoHeight: '42%',
    festiveScale: 1.2,
  },
};

export function getFontScaleVars(fontSizeId) {
  const preset = TV_FONT_SCALES[fontSizeId] || TV_FONT_SCALES.normal;
  return {
    '--tv-title-scale': String(preset.titleScale),
    '--tv-grid-title-scale': String(preset.gridTitleScale),
    '--tv-body-scale': String(preset.bodyScale),
    '--tv-price-scale': String(preset.priceScale),
    '--tv-grid-price-scale': String(preset.gridPriceScale),
    '--tv-photo-scale': String(preset.photoScale),
    '--tv-showcase-photo-h': preset.showcasePhotoHeight,
    '--tv-festive-scale': String(preset.festiveScale),
  };
}

/**
 * Paleta equivalente para Modo Cinema quando o utilizador fixa um tema estático
 */
export function getStaticThemeCinemaPalette(themeId) {
  const map = {
    esmeralda: {
      bg: '#009B55',
      pill: '#F04E23',
      pillText: '#FFFFFF',
      sticker: '#FFFFFF',
      stickerText: '#007E44',
      logo: '#FFC93C',
    },
    bistro: {
      bg: '#1E0B09',
      pill: '#E5383B',
      pillText: '#FFFFFF',
      sticker: '#FBBF24',
      stickerText: '#2B0A07',
      logo: '#FBBF24',
    },
    tropical: {
      bg: '#071E17',
      pill: '#F59E0B',
      pillText: '#0B291E',
      sticker: '#FFFFFF',
      stickerText: '#071E17',
      logo: '#10B981',
    },
    creme: {
      bg: '#FCF3E4',
      pill: '#D9381E',
      pillText: '#FFFFFF',
      sticker: '#28110B',
      stickerText: '#FCF3E4',
      logo: '#D97706',
      isLight: true,
    },
  };
  return map[themeId] || map.esmeralda;
}

/**
 * Tema sólido usado no Modo Cinema e na Grelha 3×3 com cor dinâmica por categoria.
 */
export function buildCinemaTheme(palette) {
  const isLight = Boolean(palette?.isLight);
  return {
    id: 'cinema-flat',
    flat: true,
    isLight,
    palette,
    stageStyle: { backgroundColor: palette.bg },
    textPrimary: isLight ? 'text-[#1E1410]' : 'text-white',
    textSecondary: isLight ? 'text-[#3F2A22]' : 'text-white/95',
    textMuted: isLight ? 'text-[#6E544A]' : 'text-white/80',
    headerBg: isLight ? 'bg-white/80 border-black/12' : 'bg-black/15 border-white/20',
    panelBg: isLight
      ? 'bg-white/75 border-black/12 shadow-[0_18px_42px_rgba(0,0,0,0.08)]'
      : 'bg-black/15 border-white/25 shadow-[0_20px_50px_rgba(0,0,0,0.28)]',
    cardBg: isLight
      ? 'bg-black/[0.04] border-black/15 hover:border-black/45'
      : 'bg-black/20 border-white/25 hover:border-white/70',
    cardActiveBg: isLight
      ? 'bg-black/[0.08] border-black/50 shadow-md ring-2 ring-black/20'
      : 'bg-black/35 border-white shadow-[0_0_24px_rgba(255,255,255,0.22)] ring-2 ring-white/55',
    pricePill: isLight ? 'border-black/20 shadow-md' : 'border-white shadow-md',
    pricePillActive: isLight ? 'border-black/25 shadow-lg' : 'border-white shadow-lg',
    footerBg: isLight ? 'bg-white/80 border-black/12' : 'bg-black/15 border-white/20',
    controlBg: isLight
      ? 'bg-white/90 border-black/15 text-[#1E1410] hover:bg-black/5'
      : 'bg-white/15 border-white/25 text-white hover:bg-white/25',
  };
}

/**
 * Identidade visual sólida específica para cada categoria do cardápio
 */
export const CATEGORY_ACCENTS = {
  'Prato do Dia': {
    tagline: 'Sugestão Especial do Chef',
    barBg: 'bg-[#E5383B]',
    pillBg: 'bg-[#E5383B] text-white',
    dotHex: '#EF4444',
  },
  'Pratos Principais': {
    tagline: 'Sabores Caseiros na Brasa & Fogão',
    barBg: 'bg-[#EA580C]',
    pillBg: 'bg-[#EA580C] text-white',
    dotHex: '#F97316',
  },
  'Pequeno Almoço': {
    tagline: 'Feitos na Hora Para Começar Bem',
    barBg: 'bg-[#F59E0B]',
    pillBg: 'bg-[#F59E0B] text-stone-950',
    dotHex: '#F59E0B',
  },
  'Café & Chás': {
    tagline: 'Aromas Quentes & Infusões Naturais',
    barBg: 'bg-[#D97706]',
    pillBg: 'bg-[#B45309] text-amber-50',
    dotHex: '#D97706',
  },
  'Sumos Naturais': {
    tagline: 'Fruta Fresca Espremida no Momento',
    barBg: 'bg-[#10B981]',
    pillBg: 'bg-[#059669] text-white',
    dotHex: '#10B981',
  },
  Aperitivos: {
    tagline: 'Crocantes & Petiscos Para Partilhar',
    barBg: 'bg-[#F43F5E]',
    pillBg: 'bg-[#E11D48] text-white',
    dotHex: '#F43F5E',
  },
  Sobremesas: {
    tagline: 'Doces Artesanais & Taças Cremosas',
    barBg: 'bg-[#EC4899]',
    pillBg: 'bg-[#DB2777] text-white',
    dotHex: '#EC4899',
  },
  Bebidas: {
    tagline: 'Refrescos, Cervejas & Doses',
    barBg: 'bg-[#0EA5E9]',
    pillBg: 'bg-[#0284C7] text-white',
    dotHex: '#0EA5E9',
  },
  Diversos: {
    tagline: 'Embalagens & Entretenimento',
    barBg: 'bg-[#8B5CF6]',
    pillBg: 'bg-[#7C3AED] text-white',
    dotHex: '#8B5CF6',
  },
};

export function getCategoryAccent(category) {
  return (
    CATEGORY_ACCENTS[category] || {
      tagline: 'Seleção Especial 4E&F, Lda',
      barBg: 'bg-[#E5383B]',
      pillBg: 'bg-[#E5383B] text-white',
      dotHex: '#F59E0B',
    }
  );
}

/**
 * Divide uma lista de forma equilibrada (evita um último slide solitário com apenas 1 item)
 */
export function chunkBalanced(list, maxPerSlide = 3) {
  const len = list.length;
  if (len === 0) return [];
  if (len <= maxPerSlide) return [list];

  const numSlides = Math.ceil(len / maxPerSlide);
  const baseSize = Math.floor(len / numSlides);
  const remainder = len % numSlides;

  const chunks = [];
  let cursor = 0;
  for (let i = 0; i < numSlides; i += 1) {
    const size = baseSize + (i < remainder ? 1 : 0);
    chunks.push(list.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
}

/**
 * Constrói a sequência ordenada de slides para o Carrossel TV
 */
export function buildCarouselSlides(items, enabledCategories = null, pratoDoDia = null) {
  const slides = [];
  const presentCategories = Array.from(
    new Set(items.map((item) => item.categoria).filter(Boolean))
  );

  const orderedCategories = [
    ...MENU_CATEGORIES.filter((c) => presentCategories.includes(c)),
    ...presentCategories.filter((c) => !MENU_CATEGORIES.includes(c)),
  ].filter((c) => !enabledCategories || enabledCategories.length === 0 || enabledCategories.includes(c));

  // Slide inaugural dedicado ao Prato do Dia quando ativo
  if (
    pratoDoDia &&
    pratoDoDia.disponivel &&
    (!enabledCategories ||
      enabledCategories.length === 0 ||
      enabledCategories.includes(pratoDoDia.categoria))
  ) {
    slides.push({
      id: `prato-do-dia-${pratoDoDia.id}`,
      type: 'prato-do-dia',
      category: 'Prato do Dia',
      title: 'Prato do Dia',
      subtitle: 'Sugestão Especial de Hoje',
      items: [pratoDoDia],
      pageIndex: 1,
      totalPages: 1,
    });
  }

  for (const category of orderedCategories) {
    const categoryItems = items.filter((item) => item.categoria === category);
    const chunks = chunkBalanced(categoryItems, 3);
    const accent = getCategoryAccent(category);

    chunks.forEach((chunk, idx) => {
      slides.push({
        id: `${category}-page-${idx + 1}`,
        type: 'category',
        category,
        title: category,
        subtitle: accent.tagline,
        items: chunk,
        pageIndex: idx + 1,
        totalPages: chunks.length,
      });
    });
  }

  return slides;
}

/**
 * Constrói páginas equilibradas de até 9 produtos (3 linhas × 3 colunas) para o Modo Grelha 3×3
 */
export function buildGridSlides(items, enabledCategories = null, pratoDoDia = null) {
  const PAGE_SIZE = 9; // 3 linhas × 3 colunas
  const presentCategories = Array.from(
    new Set(items.map((item) => item.categoria).filter(Boolean))
  );

  const orderedCategories = [
    ...MENU_CATEGORIES.filter((c) => presentCategories.includes(c)),
    ...presentCategories.filter((c) => !MENU_CATEGORIES.includes(c)),
  ].filter(
    (c) => !enabledCategories || enabledCategories.length === 0 || enabledCategories.includes(c)
  );

  const orderedItems = [];
  for (const cat of orderedCategories) {
    orderedItems.push(...items.filter((item) => item.categoria === cat));
  }

  const finalItems =
    pratoDoDia &&
    pratoDoDia.disponivel &&
    orderedCategories.includes(pratoDoDia.categoria)
      ? [pratoDoDia, ...orderedItems.filter((item) => item.id !== pratoDoDia.id)]
      : orderedItems;

  if (finalItems.length === 0) return [];

  const chunks = chunkBalanced(finalItems, PAGE_SIZE);
  const totalPages = chunks.length;

  return chunks.map((pageItems, i) => {
    const categoriesOnPage = Array.from(
      new Set(pageItems.map((item) => item.categoria).filter(Boolean))
    );
    const firstItem = pageItems[0];
    const leadCategory =
      firstItem && firstItem.prato_do_dia && i === 0
        ? 'Prato do Dia'
        : firstItem?.categoria || categoriesOnPage[0] || '';

    return {
      id: `grid-page-${i + 1}`,
      pageIndex: i + 1,
      totalPages,
      items: pageItems,
      categoriesOnPage,
      leadCategory,
    };
  });
}

export const TV_SPEED_OPTIONS = [
  { seconds: 2, label: '2s', hint: 'Turbo' },
  { seconds: 3, label: '3s', hint: 'Rápido' },
  { seconds: 5, label: '5s', hint: 'Equilibrado' },
  { seconds: 8, label: '8s', hint: 'Calmo' },
];

export const TV_GRID_SPEED_OPTIONS = [
  { seconds: 3, label: '3s', hint: 'Rápido' },
  { seconds: 5, label: '5s', hint: 'Ágil' },
  { seconds: 8, label: '8s', hint: 'Equilibrado' },
  { seconds: 12, label: '12s', hint: 'Calmo' },
];

export const TV_PROGRESS_SPEED_OPTIONS = [
  { speed: 0.5, label: '0.5×', hint: 'Suave' },
  { speed: 1, label: '1×', hint: 'Igual Slide' },
  { speed: 1.5, label: '1.5×', hint: 'Ágil' },
  { speed: 2, label: '2×', hint: 'Rápida' },
  { speed: 3, label: '3×', hint: 'Turbo' },
];

export const TV_PROGRESS_EASINGS = [
  { id: 'linear', label: 'Constante', hint: 'Ritmo uniforme' },
  { id: 'ease-out', label: 'Rápida no início', hint: 'Arranque veloz' },
  { id: 'ease-in-out', label: 'Aceleração suave', hint: 'Início e fim suaves' },
];

export const TV_INITIAL_SCENE = {
  slideIndex: 0,
  activeItemIndex: 0,
  cinemaFlatIndex: 0,
  gridSlideIndex: 0,
  isPlaying: true,
  manualTick: 0,
};

export function normalizeAnnouncement(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  if (!id || id === 'natal') return null;
  const title = String(raw.title || '').trim();
  const message = String(raw.message || '').trim();
  const imageUrl = String(raw.imageUrl || '').trim();
  if (!title && !message && !imageUrl) return null;

  return {
    id,
    tag: String(raw.tag || '').trim().slice(0, 32),
    title: title.slice(0, 120),
    message: message.slice(0, 480),
    imageUrl,
    footerNote: String(raw.footerNote || '').trim().slice(0, 120),
    createdAt: Number(raw.createdAt) || 0,
  };
}

export function normalizeAnnouncements(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];
  for (const entry of list) {
    const clean = normalizeAnnouncement(entry);
    if (!clean || seen.has(clean.id)) continue;
    seen.add(clean.id);
    result.push(clean);
    if (result.length >= 20) break;
  }
  return result;
}

export const DEFAULT_FESTIVE_TEXT = {
  headline: 'Feliz Natal',
  subtitle: '& Boas Festas',
  message:
    'A nossa mesa está posta com os melhores sabores para celebrar consigo. Venha partilhar a alegria, o aconchego e um brinde a um Próspero Ano Novo!',
  signature: 'Com carinho, 4E&F, Lda',
  hours: 'Esperamos por si todos os dias das 08h às 22h',
};

export function normalizeFestiveText(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_FESTIVE_TEXT };
  }
  const cleanField = (key, maxLen) =>
    typeof raw[key] === 'string'
      ? raw[key].trim().slice(0, maxLen)
      : DEFAULT_FESTIVE_TEXT[key];

  return {
    headline: cleanField('headline', 80),
    subtitle: cleanField('subtitle', 80),
    message: cleanField('message', 380),
    signature: cleanField('signature', 90),
    hours: cleanField('hours', 110),
  };
}

export const DEFAULT_TV_SETTINGS = {
  layout: 'grid', // 'grid' | 'vitrine' | 'cinema'
  themeId: 'esmeralda',
  customColors: { ...DEFAULT_CUSTOM_COLORS },
  fontSize: 'normal', // 'normal' | 'medium' | 'large' | 'xlarge'
  intervalSeconds: 5,
  gridIntervalSeconds: 6,
  showProgressBar: true,
  progressBarSpeed: 1,
  progressBarEasing: 'linear',
  enabledCategories: [], // [] = todas
  showQrBadge: true,
  autoColorChange: true,
  lockedColorCategory: null,
  showFestiveSlide: true,
  activeAnnouncementId: 'natal',
  announcements: [],
  festiveText: { ...DEFAULT_FESTIVE_TEXT },
};

export function normalizeTvSettings(raw, fallback = DEFAULT_TV_SETTINGS) {
  const safeLayout =
    raw?.layout === 'vitrine' || raw?.layout === 'cinema' || raw?.layout === 'grid'
      ? raw.layout
      : fallback.layout;
  const safeTheme = TV_THEMES[raw?.themeId] ? raw.themeId : fallback.themeId;
  const safeFontSize = TV_FONT_SCALES[raw?.fontSize] ? raw.fontSize : fallback.fontSize;
  const rawSeconds = Number(raw?.intervalSeconds);
  const safeInterval =
    !Number.isNaN(rawSeconds) && rawSeconds >= 1 && rawSeconds <= 60
      ? Math.round(rawSeconds)
      : fallback.intervalSeconds;
  const rawGridSeconds = Number(raw?.gridIntervalSeconds);
  const safeGridInterval =
    !Number.isNaN(rawGridSeconds) && rawGridSeconds >= 2 && rawGridSeconds <= 60
      ? Math.round(rawGridSeconds)
      : fallback.gridIntervalSeconds ?? 6;
  const rawBarSpeed = Number(raw?.progressBarSpeed);
  const safeBarSpeed =
    Number.isFinite(rawBarSpeed) && rawBarSpeed >= 0.5 && rawBarSpeed <= 3
      ? Math.round(rawBarSpeed * 10) / 10
      : fallback.progressBarSpeed ?? 1;
  const safeBarEasing =
    raw?.progressBarEasing === 'ease-out' || raw?.progressBarEasing === 'ease-in-out'
      ? raw.progressBarEasing
      : raw?.progressBarEasing === 'linear'
        ? 'linear'
        : fallback.progressBarEasing ?? 'linear';
  const safeAnnouncements = normalizeAnnouncements(
    raw?.announcements ?? fallback.announcements
  );
  const rawActiveId = String(
    raw?.activeAnnouncementId ?? fallback.activeAnnouncementId ?? 'natal'
  ).trim();
  const hasMatchingAd =
    rawActiveId && rawActiveId !== 'natal' && safeAnnouncements.some((a) => a.id === rawActiveId);

  return {
    ...DEFAULT_TV_SETTINGS,
    ...raw,
    layout: safeLayout,
    themeId: safeTheme,
    fontSize: safeFontSize,
    intervalSeconds: safeInterval,
    gridIntervalSeconds: safeGridInterval,
    showProgressBar: raw?.showProgressBar !== false,
    progressBarSpeed: safeBarSpeed,
    progressBarEasing: safeBarEasing,
    enabledCategories: Array.isArray(raw?.enabledCategories) ? raw.enabledCategories : [],
    showQrBadge: raw?.showQrBadge !== false,
    autoColorChange: raw?.autoColorChange !== false,
    lockedColorCategory: raw?.lockedColorCategory ?? null,
    showFestiveSlide: raw?.showFestiveSlide !== false,
    activeAnnouncementId: hasMatchingAd ? rawActiveId : 'natal',
    announcements: safeAnnouncements,
    festiveText: normalizeFestiveText(raw?.festiveText ?? fallback.festiveText),
    customColors: normalizeCustomColors(raw?.customColors || fallback.customColors),
  };
}

export function loadSavedTvSettings(
  storageKey,
  { legacyStorageKey = '4ef_tv_settings_v2', applyUrlParams = false } = {}
) {
  let saved = { ...DEFAULT_TV_SETTINGS, customColors: { ...DEFAULT_CUSTOM_COLORS } };
  let hadSavedCustomColors = false;

  if (typeof window !== 'undefined' && storageKey) {
    try {
      const rawV3 = localStorage.getItem(storageKey);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        hadSavedCustomColors = Boolean(parsed?.customColors);
        saved = { ...DEFAULT_TV_SETTINGS, ...parsed };
      } else if (legacyStorageKey) {
        const rawLegacy = localStorage.getItem(legacyStorageKey);
        if (rawLegacy) {
          const parsedLegacy = JSON.parse(rawLegacy);
          hadSavedCustomColors = Boolean(parsedLegacy?.customColors);
          saved = {
            ...DEFAULT_TV_SETTINGS,
            ...parsedLegacy,
            layout: DEFAULT_TV_SETTINGS.layout,
            themeId: DEFAULT_TV_SETTINGS.themeId,
          };
        }
      }
    } catch {
      // Ignora erro de localStorage
    }
  }

  if (!hadSavedCustomColors && saved.themeId && TV_THEMES[saved.themeId]) {
    const seeded = getStaticThemeCinemaPalette(saved.themeId);
    saved.customColors = {
      bg: seeded.bg,
      pill: seeded.pill,
      sticker: seeded.sticker,
    };
  }

  if (applyUrlParams && typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const modo = params.get('modo');
    const tema = params.get('tema');
    const tempo = Number(params.get('tempo'));
    const categoria = params.get('categoria');

    if (modo === 'vitrine' || modo === 'cinema' || modo === 'grid') {
      saved.layout = modo;
    } else if (modo === 'grelha' || modo === '3x3' || modo === '6x3' || modo === 'tabela') {
      saved.layout = 'grid';
    }
    if (tema && TV_THEMES[tema]) {
      saved.themeId = tema;
      const temaPalette = getStaticThemeCinemaPalette(tema);
      saved.customColors = {
        bg: temaPalette.bg,
        pill: temaPalette.pill,
        sticker: temaPalette.sticker,
      };
    }
    const cor1 = params.get('cor1') ?? params.get('bg');
    const cor2 = params.get('cor2') ?? params.get('pill');
    const cor3 = params.get('cor3') ?? params.get('sticker');
    if (cor1 || cor2 || cor3) {
      saved.customColors = {
        bg: normalizeHexColor(cor1, saved.customColors.bg),
        pill: normalizeHexColor(cor2, saved.customColors.pill),
        sticker: normalizeHexColor(cor3, saved.customColors.sticker),
      };
      saved.autoColorChange = false;
    }
    if (!Number.isNaN(tempo) && tempo >= 1 && tempo <= 60) {
      saved.intervalSeconds = Math.round(tempo);
    }
    if (categoria) {
      saved.enabledCategories = categoria
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (params.get('cor') === 'fixa') saved.autoColorChange = false;
    const letra = params.get('letra');
    if (letra && TV_FONT_SCALES[letra]) saved.fontSize = letra;
  }

  return normalizeTvSettings(saved);
}

/**
 * Calcula todos os slides e listas sincronizadas de Vitrine, Cinema e Grelha 3×3
 * a partir dos itens disponíveis e das configurações da TV.
 */
export function buildAllTvLayoutData(items, settings) {
  const safeItems = Array.isArray(items) ? items.filter((i) => i && i.disponivel !== false) : [];
  const pratoDoDia = safeItems.find((item) => item.prato_do_dia && item.disponivel) || null;
  const present = new Set(safeItems.map((item) => item.categoria).filter(Boolean));
  const ordered = MENU_CATEGORIES.filter((cat) => present.has(cat));
  const extras = Array.from(present).filter((cat) => !MENU_CATEGORIES.includes(cat));
  const allAvailableCategories = [...ordered, ...extras];

  const baseSlides = buildCarouselSlides(safeItems, settings.enabledCategories, pratoDoDia);
  const hasFestiveStep = settings.showFestiveSlide !== false;
  const slides =
    !hasFestiveStep || baseSlides.length === 0
      ? baseSlides
      : [
          ...baseSlides,
          {
            id: 'natal-boas-festas',
            type: 'festive',
            category: 'Boas Festas',
            title: 'Feliz Natal & Boas Festas',
            subtitle: '4E&F, Lda',
            items: [{ id: 'festive-item' }],
            pageIndex: 1,
            totalPages: 1,
          },
        ];

  const gridSlides = buildGridSlides(safeItems, settings.enabledCategories, pratoDoDia);
  const enabledSet =
    settings.enabledCategories && settings.enabledCategories.length > 0
      ? new Set(settings.enabledCategories)
      : null;

  const cinemaOrdered = [];
  for (const cat of allAvailableCategories) {
    if (enabledSet && !enabledSet.has(cat)) continue;
    cinemaOrdered.push(...safeItems.filter((i) => i.categoria === cat));
  }
  const cinemaItems =
    pratoDoDia && (!enabledSet || enabledSet.has(pratoDoDia.categoria))
      ? [pratoDoDia, ...cinemaOrdered.filter((i) => i.id !== pratoDoDia.id)]
      : cinemaOrdered;

  return {
    pratoDoDia,
    allAvailableCategories,
    baseSlides,
    slides,
    gridSlides,
    cinemaItems,
    hasFestiveStep,
    totalCinemaSteps:
      hasFestiveStep && cinemaItems.length > 0 ? cinemaItems.length + 1 : cinemaItems.length,
    totalGridSteps:
      hasFestiveStep && gridSlides.length > 0 ? gridSlides.length + 1 : gridSlides.length,
  };
}
