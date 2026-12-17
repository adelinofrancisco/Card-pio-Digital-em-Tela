import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import {
  AlertCircle,
  Eye,
  Loader2,
  UtensilsCrossed,
} from 'lucide-react';
import CarouselHeader from '../components/carousel/CarouselHeader';
import CarouselShowcaseSlide from '../components/carousel/CarouselShowcaseSlide';
import CarouselCinemaSlide from '../components/carousel/CarouselCinemaSlide';
import CarouselGridSlide from '../components/carousel/CarouselGridSlide';
import CarouselFestiveSlide from '../components/carousel/CarouselFestiveSlide';
import CarouselSettingsModal from '../components/carousel/CarouselSettingsModal';
import useYouTubeMusic from '../hooks/useYouTubeMusic';
import {
  getPublicAppUrl,
  MENU_CATEGORIES,
} from '../lib/formatters';
import { menuService } from '../lib/supabaseClient';
import {
  buildCarouselSlides,
  buildCinemaTheme,
  buildGridSlides,
  FESTIVE_PALETTE,
  getCinemaPalette,
  getStaticThemeCinemaPalette,
  TV_THEMES,
} from '../lib/tvThemes';

const TV_SETTINGS_STORAGE_KEY = '4ef_tv_settings_v3';
const LEGACY_SETTINGS_STORAGE_KEY = '4ef_tv_settings_v2';

const DEFAULT_SETTINGS = {
  layout: 'grid', // 'grid' | 'vitrine' | 'cinema'
  themeId: 'esmeralda', // 'esmeralda' | 'bistro' | 'tropical' | 'creme'
  intervalSeconds: 6,
  enabledCategories: [], // [] = todas
  showQrBadge: true,
  autoDimControls: true,
  autoColorChange: true,
  lockedColorCategory: null,
  hideHeader: false,
  showFestiveSlide: true,
};

function loadInitialSettings() {
  let saved = { ...DEFAULT_SETTINGS };

  try {
    const rawV3 = localStorage.getItem(TV_SETTINGS_STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      saved = { ...DEFAULT_SETTINGS, ...parsed };
    } else {
      const rawLegacy = localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
      if (rawLegacy) {
        const parsedLegacy = JSON.parse(rawLegacy);
        // Preserva preferências existentes, iniciando no formato padrão Grelha 3×3
        saved = {
          ...DEFAULT_SETTINGS,
          ...parsedLegacy,
          layout: DEFAULT_SETTINGS.layout,
          themeId: DEFAULT_SETTINGS.themeId,
        };
      }
    }
  } catch {
    // Ignora erro de localStorage
  }

  // Sobrescrita opcional via parâmetros de URL para ecrãs dedicados / TVs
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const modo = params.get('modo');
    const tema = params.get('tema');
    const tempo = Number(params.get('tempo'));
    const categoria = params.get('categoria');
    const kiosk = params.get('kiosk');

    if (modo === 'vitrine' || modo === 'cinema' || modo === 'grid') {
      saved.layout = modo;
    } else if (modo === 'grelha' || modo === '3x3' || modo === '6x3' || modo === 'tabela') {
      saved.layout = 'grid';
    }
    if (tema && TV_THEMES[tema]) saved.themeId = tema;
    if (!Number.isNaN(tempo) && tempo >= 3 && tempo <= 60) saved.intervalSeconds = tempo;
    if (categoria) {
      saved.enabledCategories = categoria
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (kiosk === '1') saved.autoDimControls = true;
    const barra = params.get('barra') ?? params.get('header');
    if (barra === '0' || barra === 'false') saved.hideHeader = true;
    if (params.get('cor') === 'fixa') saved.autoColorChange = false;
  }

  if (!TV_THEMES[saved.themeId]) saved.themeId = DEFAULT_SETTINGS.themeId;
  return saved;
}

export default function CarouselMenu() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [settings, setSettings] = useState(loadInitialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [cinemaFlatIndex, setCinemaFlatIndex] = useState(0);
  const [gridSlideIndex, setGridSlideIndex] = useState(0);
  const [manualTick, setManualTick] = useState(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsDimmed, setControlsDimmed] = useState(false);

  const music = useYouTubeMusic();

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora erro de persistência
      }
      return next;
    });
  }, []);

  const resetDefaults = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
    try {
      localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {
      // Ignora
    }
  }, []);

  // Carregamento inicial + sincronização em tempo real
  useEffect(() => {
    let active = true;

    async function fetchMenu(silent = false) {
      try {
        if (!silent) setLoading(true);
        setError('');
        const data = await menuService.listItems({ onlyAvailable: true });
        if (active) setItems(data);
      } catch (err) {
        if (active && !silent) {
          setError(err?.message || 'Não foi possível carregar o menu neste momento.');
        }
      } finally {
        if (active && !silent) setLoading(false);
      }
    }

    fetchMenu(false);

    const unsubscribe = menuService.subscribeToChanges(() => fetchMenu(true));
    const pollTimer = setInterval(() => fetchMenu(true), 30000);

    return () => {
      active = false;
      unsubscribe();
      clearInterval(pollTimer);
    };
  }, []);

  const pratoDoDia = useMemo(
    () => items.find((item) => item.prato_do_dia && item.disponivel) || null,
    [items]
  );

  const allAvailableCategories = useMemo(() => {
    const present = new Set(items.map((item) => item.categoria).filter(Boolean));
    const ordered = MENU_CATEGORIES.filter((cat) => present.has(cat));
    const extras = Array.from(present).filter((cat) => !MENU_CATEGORIES.includes(cat));
    return [...ordered, ...extras];
  }, [items]);

  const baseSlides = useMemo(
    () => buildCarouselSlides(items, settings.enabledCategories, pratoDoDia),
    [items, settings.enabledCategories, pratoDoDia]
  );

  const slides = useMemo(() => {
    if (settings.showFestiveSlide === false || baseSlides.length === 0) {
      return baseSlides;
    }
    return [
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
  }, [baseSlides, settings.showFestiveSlide]);

  const gridSlides = useMemo(
    () => buildGridSlides(items, settings.enabledCategories, pratoDoDia),
    [items, settings.enabledCategories, pratoDoDia]
  );

  // Lista linear para o Modo Cinema
  const cinemaItems = useMemo(() => {
    const enabledSet =
      settings.enabledCategories && settings.enabledCategories.length > 0
        ? new Set(settings.enabledCategories)
        : null;

    const ordered = [];
    for (const cat of allAvailableCategories) {
      if (enabledSet && !enabledSet.has(cat)) continue;
      ordered.push(...items.filter((i) => i.categoria === cat));
    }

    if (pratoDoDia && (!enabledSet || enabledSet.has(pratoDoDia.categoria))) {
      return [pratoDoDia, ...ordered.filter((i) => i.id !== pratoDoDia.id)];
    }
    return ordered;
  }, [items, allAvailableCategories, settings.enabledCategories, pratoDoDia]);

  const hasFestiveStep = settings.showFestiveSlide !== false;
  const totalCinemaSteps =
    hasFestiveStep && cinemaItems.length > 0 ? cinemaItems.length + 1 : cinemaItems.length;
  const totalGridSteps =
    hasFestiveStep && gridSlides.length > 0 ? gridSlides.length + 1 : gridSlides.length;

  // Mantém índices dentro dos limites após atualizações ao vivo
  useEffect(() => {
    if (slides.length > 0 && slideIndex >= slides.length) {
      setSlideIndex(0);
      setActiveItemIndex(0);
    }
  }, [slides.length, slideIndex]);

  useEffect(() => {
    if (totalCinemaSteps > 0 && cinemaFlatIndex >= totalCinemaSteps) {
      setCinemaFlatIndex(0);
    }
  }, [totalCinemaSteps, cinemaFlatIndex]);

  useEffect(() => {
    if (totalGridSteps > 0 && gridSlideIndex >= totalGridSteps) {
      setGridSlideIndex(0);
    }
  }, [totalGridSteps, gridSlideIndex]);

  // Pré-carrega a fotografia festiva para evitar clarões vermelhos na transição de ecrã
  useEffect(() => {
    if (!hasFestiveStep) return;
    const img = new Image();
    img.src = '/images/natal-boas-festas.jpg';
  }, [hasFestiveStep]);

  const currentSlide = slides[slideIndex] || slides[0] || null;
  const currentGridSlide =
    gridSlideIndex < gridSlides.length ? gridSlides[gridSlideIndex] : gridSlides[0] || null;

  const isCinemaMode = settings.layout === 'cinema' && !loading && !error && cinemaItems.length > 0;
  const isGridMode = settings.layout === 'grid' && !loading && !error && gridSlides.length > 0;
  const isFestiveActive = useMemo(() => {
    if (loading || error || !hasFestiveStep) return false;
    if (settings.layout === 'cinema') {
      return cinemaItems.length > 0 && cinemaFlatIndex === cinemaItems.length;
    }
    if (settings.layout === 'grid') {
      return gridSlides.length > 0 && gridSlideIndex === gridSlides.length;
    }
    return currentSlide?.type === 'festive';
  }, [
    loading,
    error,
    hasFestiveStep,
    settings.layout,
    cinemaItems.length,
    cinemaFlatIndex,
    gridSlides.length,
    gridSlideIndex,
    currentSlide,
  ]);

  const activeCinemaItem = cinemaItems[cinemaFlatIndex] || cinemaItems[0] || null;

  const currentDynamicColorCategory = isCinemaMode
    ? activeCinemaItem?.prato_do_dia
      ? 'Prato do Dia'
      : activeCinemaItem?.categoria || 'Pratos Principais'
    : isGridMode
      ? currentGridSlide?.leadCategory || 'Pratos Principais'
      : 'Pratos Principais';

  const isColorPaused =
    (isCinemaMode || isGridMode) &&
    (!settings.autoColorChange || Boolean(settings.lockedColorCategory));

  const activeDynamicPalette = useMemo(() => {
    if (!settings.autoColorChange) {
      return getStaticThemeCinemaPalette(settings.themeId);
    }
    if (settings.lockedColorCategory) {
      return getCinemaPalette(settings.lockedColorCategory);
    }
    return getCinemaPalette(currentDynamicColorCategory);
  }, [
    settings.autoColorChange,
    settings.themeId,
    settings.lockedColorCategory,
    currentDynamicColorCategory,
  ]);

  const theme = isFestiveActive
    ? buildCinemaTheme(FESTIVE_PALETTE)
    : isCinemaMode
      ? buildCinemaTheme(activeDynamicPalette)
      : isGridMode && (settings.autoColorChange || settings.lockedColorCategory)
        ? buildCinemaTheme(activeDynamicPalette)
        : TV_THEMES[settings.themeId] || TV_THEMES.esmeralda;

  // Navegação do Carrossel
  const goNextItem = useCallback(() => {
    if (settings.layout === 'cinema') {
      if (totalCinemaSteps === 0) return;
      setCinemaFlatIndex((prev) => (prev + 1) % totalCinemaSteps);
      return;
    }
    if (settings.layout === 'grid') {
      if (totalGridSteps === 0) return;
      setGridSlideIndex((prev) => (prev + 1) % totalGridSteps);
      return;
    }

    if (slides.length === 0) return;
    const slide = slides[slideIndex] || slides[0];
    if (activeItemIndex + 1 < slide.items.length) {
      setActiveItemIndex((prev) => prev + 1);
    } else {
      setSlideIndex((prev) => (prev + 1) % slides.length);
      setActiveItemIndex(0);
    }
  }, [
    settings.layout,
    totalCinemaSteps,
    totalGridSteps,
    slides,
    slideIndex,
    activeItemIndex,
  ]);

  const goPrevItem = useCallback(() => {
    if (settings.layout === 'cinema') {
      if (totalCinemaSteps === 0) return;
      setCinemaFlatIndex((prev) => (prev - 1 + totalCinemaSteps) % totalCinemaSteps);
      return;
    }
    if (settings.layout === 'grid') {
      if (totalGridSteps === 0) return;
      setGridSlideIndex((prev) => (prev - 1 + totalGridSteps) % totalGridSteps);
      return;
    }

    if (slides.length === 0) return;
    if (activeItemIndex > 0) {
      setActiveItemIndex((prev) => prev - 1);
    } else {
      const prevIdx = (slideIndex - 1 + slides.length) % slides.length;
      setSlideIndex(prevIdx);
      setActiveItemIndex(Math.max(0, slides[prevIdx].items.length - 1));
    }
  }, [
    settings.layout,
    totalCinemaSteps,
    totalGridSteps,
    slides,
    slideIndex,
    activeItemIndex,
  ]);

  const goNextSlide = useCallback(() => {
    if (settings.layout === 'cinema' || settings.layout === 'grid') {
      goNextItem();
      setManualTick((t) => t + 1);
      return;
    }
    if (slides.length === 0) return;
    setSlideIndex((prev) => (prev + 1) % slides.length);
    setActiveItemIndex(0);
    setManualTick((t) => t + 1);
  }, [settings.layout, goNextItem, slides.length]);

  const goPrevSlide = useCallback(() => {
    if (settings.layout === 'cinema' || settings.layout === 'grid') {
      goPrevItem();
      setManualTick((t) => t + 1);
      return;
    }
    if (slides.length === 0) return;
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
    setActiveItemIndex(0);
    setManualTick((t) => t + 1);
  }, [settings.layout, goPrevItem, slides.length]);

  const handleSelectCategory = useCallback(
    (category) => {
      if (category === 'Boas Festas') {
        if (settings.layout === 'cinema') {
          setCinemaFlatIndex(cinemaItems.length);
        } else if (settings.layout === 'grid') {
          setGridSlideIndex(gridSlides.length);
        } else {
          const festiveIdx = slides.findIndex((s) => s.type === 'festive');
          if (festiveIdx >= 0) {
            setSlideIndex(festiveIdx);
            setActiveItemIndex(0);
          }
        }
        setManualTick((t) => t + 1);
        return;
      }

      if (settings.layout === 'cinema') {
        if (category === 'Prato do Dia') {
          setCinemaFlatIndex(0);
        } else {
          let foundIdx = cinemaItems.findIndex(
            (i, idx) => i.categoria === category && !(idx === 0 && i.prato_do_dia)
          );
          if (foundIdx < 0) {
            foundIdx = cinemaItems.findIndex((i) => i.categoria === category);
          }
          if (foundIdx >= 0) setCinemaFlatIndex(foundIdx);
        }
      } else if (settings.layout === 'grid') {
        if (category === 'Prato do Dia') {
          setGridSlideIndex(0);
        } else {
          const foundGridIdx = gridSlides.findIndex((s) =>
            s.items.some((i) => i.categoria === category)
          );
          if (foundGridIdx >= 0) setGridSlideIndex(foundGridIdx);
        }
      } else {
        const foundSlideIdx = slides.findIndex((s) => s.category === category);
        if (foundSlideIdx >= 0) {
          setSlideIndex(foundSlideIdx);
          setActiveItemIndex(0);
        }
      }
      setManualTick((t) => t + 1);
    },
    [settings.layout, cinemaItems, gridSlides, slides]
  );

  const gridPageSeconds = Math.max(settings.intervalSeconds * 2, 10);
  const festiveDurationSeconds = Math.max(settings.intervalSeconds * 2, 10);

  // Temporizador automático do carrossel
  useEffect(() => {
    if (!isPlaying || settingsOpen || loading || error) return;
    const totalCount =
      settings.layout === 'cinema'
        ? totalCinemaSteps
        : settings.layout === 'grid'
          ? totalGridSteps
          : slides.length;
    if (totalCount === 0) return;

    const delayMs = isFestiveActive
      ? festiveDurationSeconds * 1000
      : settings.layout === 'grid'
        ? gridPageSeconds * 1000
        : settings.intervalSeconds * 1000;

    const timeout = setTimeout(() => {
      goNextItem();
    }, delayMs);

    return () => clearTimeout(timeout);
  }, [
    isPlaying,
    settingsOpen,
    loading,
    error,
    settings.layout,
    settings.intervalSeconds,
    gridPageSeconds,
    festiveDurationSeconds,
    isFestiveActive,
    totalCinemaSteps,
    totalGridSteps,
    slides.length,
    slideIndex,
    activeItemIndex,
    cinemaFlatIndex,
    gridSlideIndex,
    manualTick,
    goNextItem,
  ]);

  // Ecrã inteiro (Fullscreen API)
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Alguns browsers móveis restringem Fullscreen API
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleColorPause = useCallback(() => {
    if (!settings.autoColorChange || settings.lockedColorCategory) {
      updateSettings({ autoColorChange: true, lockedColorCategory: null });
    } else {
      updateSettings({
        autoColorChange: true,
        lockedColorCategory: currentDynamicColorCategory,
      });
    }
  }, [
    settings.autoColorChange,
    settings.lockedColorCategory,
    currentDynamicColorCategory,
    updateSettings,
  ]);

  // Atalhos de teclado para controlo remoto / PC na TV
  useEffect(() => {
    const onKeyDown = (e) => {
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false);
        return;
      }

      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNextItem();
        setManualTick((t) => t + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevItem();
        setManualTick((t) => t + 1);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        goNextSlide();
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        goPrevSlide();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        music.togglePlay();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if ((e.key === 'c' || e.key === 'C') && (isCinemaMode || isGridMode)) {
        e.preventDefault();
        toggleColorPause();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        updateSettings({ hideHeader: !settings.hideHeader });
      } else if (e.key === 'Escape' && settings.hideHeader) {
        e.preventDefault();
        updateSettings({ hideHeader: false });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    settingsOpen,
    settings.hideHeader,
    isCinemaMode,
    isGridMode,
    goNextItem,
    goPrevItem,
    goNextSlide,
    goPrevSlide,
    toggleFullscreen,
    toggleColorPause,
    updateSettings,
    music.togglePlay,
  ]);

  // Auto-atenuação dos botões quando não há movimento do rato
  useEffect(() => {
    if (!settings.autoDimControls || settingsOpen) {
      setControlsDimmed(false);
      return;
    }

    let idleTimer = setTimeout(() => setControlsDimmed(true), 4500);

    const wake = () => {
      setControlsDimmed(false);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setControlsDimmed(true), 4500);
    };

    window.addEventListener('mousemove', wake, { passive: true });
    window.addEventListener('touchstart', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('touchstart', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [settings.autoDimControls, settingsOpen]);

  const qrListaUrl = useMemo(() => getPublicAppUrl('/lista'), []);
  const timerKey = `${settings.layout}-${slideIndex}-${activeItemIndex}-${cinemaFlatIndex}-${gridSlideIndex}-${manualTick}-${settings.intervalSeconds}`;

  const cycleLayoutMode = useCallback(() => {
    const order = ['vitrine', 'cinema', 'grid'];
    const currentIdx = order.indexOf(settings.layout);
    const nextLayout = order[(currentIdx + 1) % order.length];
    updateSettings({ layout: nextLayout });
    setManualTick((t) => t + 1);
  }, [settings.layout, updateSettings]);

  return (
    <div
      style={theme.stageStyle}
      className={`tv-stage-screen flex min-h-screen flex-col transition-colors duration-1000 ease-out lg:h-screen lg:overflow-hidden ${theme.textPrimary}`}
    >
      {/* Cabeçalho TV Limpo (pode ser omitido para ecrã completo) */}
      {!settings.hideHeader ? (
        <CarouselHeader
          theme={theme}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onPrevSlide={goPrevSlide}
          onNextSlide={goNextSlide}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          layoutMode={settings.layout}
          onToggleLayout={cycleLayoutMode}
          isColorPaused={isColorPaused}
          onToggleColorPause={toggleColorPause}
          onHideHeader={() => updateSettings({ hideHeader: true })}
          onOpenSettings={() => setSettingsOpen(true)}
          controlsDimmed={controlsDimmed}
          music={music}
        />
      ) : (
        <button
          type="button"
          onClick={() => updateSettings({ hideHeader: false })}
          title="Mostrar barra superior (H)"
          aria-label="Mostrar barra superior"
          className={`tv-eye-btn fixed right-2.5 top-2.5 z-40 flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition-all duration-500 ${
            theme.isLight
              ? 'border-black/10 bg-black/5 text-[#28110B]/55 hover:bg-black/15 hover:text-[#28110B]'
              : 'border-white/10 bg-black/20 text-white/55 hover:border-white/30 hover:bg-black/45 hover:text-white'
          } ${
            controlsDimmed
              ? 'pointer-events-none opacity-0'
              : 'opacity-30 hover:scale-105 hover:opacity-95'
          }`}
        >
          <Eye className="tv-eye-icon h-3.5 w-3.5" />
        </button>
      )}

      {/* Palco Principal do Carrossel */}
      <main
        className={`mx-auto flex w-full flex-1 min-h-0 flex-col ${
          isFestiveActive
            ? 'max-w-none px-0 py-0'
            : isGridMode
              ? 'tv-shell-width tv-main-pad px-3 py-2.5 sm:px-5 sm:py-3'
              : 'tv-shell-width tv-main-pad px-3 py-3 sm:px-5 sm:py-4'
        }`}
      >
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <Loader2 className="h-10 w-10 lg:h-[clamp(40px,3vw,96px)] lg:w-[clamp(40px,3vw,96px)] animate-spin text-amber-400" />
            <p className={`tv-showcase-row-desc text-sm font-semibold ${theme.textSecondary}`}>
              A preparar o Menu Carrossel da 4E&F, Lda...
            </p>
          </div>
        ) : error ? (
          <div className="m-auto max-w-md rounded-3xl border border-red-500/40 bg-red-950/60 p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
            <h2 className="mt-3 text-lg font-extrabold text-white">
              Erro ao carregar o menu
            </h2>
            <p className="mt-1 text-sm text-red-200/80">{error}</p>
          </div>
        ) : slides.length === 0 ? (
          <div className={`m-auto max-w-md rounded-3xl border p-8 text-center ${theme.panelBg}`}>
            <UtensilsCrossed className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className={`mt-3 text-lg font-extrabold ${theme.textPrimary}`}>
              Nenhum prato selecionado para exibição
            </h2>
            <p className={`mt-1 text-sm ${theme.textSecondary}`}>
              Verifique os filtros de categoria ou o stock no painel administrativo.
            </p>
            <button
              type="button"
              onClick={() => updateSettings({ enabledCategories: [] })}
              className="mt-4 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-stone-950"
            >
              Mostrar todas as categorias
            </button>
          </div>
        ) : isFestiveActive ? (
          <CarouselFestiveSlide
            durationSeconds={festiveDurationSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
          />
        ) : settings.layout === 'cinema' ? (
          <CarouselCinemaSlide
            items={cinemaItems}
            activeFlatIndex={cinemaFlatIndex}
            onSelectFlatIndex={(idx) => {
              setCinemaFlatIndex(idx);
              setManualTick((t) => t + 1);
            }}
            intervalSeconds={settings.intervalSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
            showQrBadge={settings.showQrBadge}
            qrListaUrl={qrListaUrl}
            paletteOverride={activeDynamicPalette}
          />
        ) : settings.layout === 'grid' ? (
          <CarouselGridSlide
            slides={gridSlides}
            slideIndex={gridSlideIndex}
            theme={theme}
            pageSeconds={gridPageSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
          />
        ) : (
          <CarouselShowcaseSlide
            slide={currentSlide}
            activeItemIndex={activeItemIndex}
            onSelectItem={(idx) => {
              setActiveItemIndex(idx);
              setManualTick((t) => t + 1);
            }}
            theme={theme}
            intervalSeconds={settings.intervalSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
          />
        )}
      </main>

      {/* Rodapé minimalista com apenas o QR Code (oculto no Cinema, Grelha 3×3 e Boas Festas) */}
      {!loading &&
        !isCinemaMode &&
        !isGridMode &&
        !isFestiveActive &&
        settings.showQrBadge && (
      <footer
        className={`relative z-20 border-t transition-colors duration-500 ${theme.footerBg}`}
      >
        <div className="tv-shell-width tv-footer-pad mx-auto flex w-full items-center justify-end px-3 py-2 sm:px-5">
          <Link
            to="/lista"
            title="Ver cardápio completo em lista"
            aria-label="Abrir cardápio no telemóvel via QR Code"
            className="tv-footer-qr inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 shadow-md transition hover:scale-105"
          >
            <QRCodeCanvas
              value={qrListaUrl}
              size={96}
              style={{ width: '100%', height: '100%' }}
              bgColor="#ffffff"
              fgColor="#1b0a09"
              level="M"
            />
          </Link>
        </div>
      </footer>
      )}

      {/* Host permanente do leitor YouTube IFrame (continua a tocar mesmo com a barra oculta) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-1 right-1 -z-10 h-[120px] w-[200px] overflow-hidden opacity-[0.001] select-none"
      >
        <div ref={music.playerHostRef} />
      </div>

      {/* Modal de Configurações do Ecrã TV */}
      <CarouselSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        allCategories={allAvailableCategories}
        onResetDefaults={resetDefaults}
        onPreviewFestive={() => handleSelectCategory('Boas Festas')}
      />
    </div>
  );
}
