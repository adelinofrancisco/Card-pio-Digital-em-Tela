import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  pickSyncScene,
  TV_SCENE_STORAGE_KEY,
  TV_SETTINGS_STORAGE_KEY,
  tvSyncService,
} from '../lib/tvSyncService';
import {
  buildCarouselSlides,
  buildCinemaTheme,
  buildCustomPalette,
  buildGridSlides,
  DEFAULT_CUSTOM_COLORS,
  FESTIVE_PALETTE,
  getCinemaPalette,
  getFontScaleVars,
  getStaticThemeCinemaPalette,
  normalizeCustomColors,
  normalizeHexColor,
  TV_FONT_SCALES,
  TV_THEMES,
} from '../lib/tvThemes';

const LEGACY_SETTINGS_STORAGE_KEY = '4ef_tv_settings_v2';

const INITIAL_SCENE = {
  slideIndex: 0,
  activeItemIndex: 0,
  cinemaFlatIndex: 0,
  gridSlideIndex: 0,
  isPlaying: true,
  manualTick: 0,
};

function loadInitialScene() {
  if (typeof window === 'undefined') return { ...INITIAL_SCENE };
  try {
    const raw = window.sessionStorage.getItem(TV_SCENE_STORAGE_KEY);
    if (raw) {
      const clean = pickSyncScene(JSON.parse(raw));
      if (clean) return clean;
    }
  } catch {
    // Ignora erro de sessionStorage
  }
  return { ...INITIAL_SCENE };
}

const DEFAULT_SETTINGS = {
  layout: 'grid', // 'grid' | 'vitrine' | 'cinema'
  themeId: 'esmeralda', // 'esmeralda' | 'bistro' | 'tropical' | 'creme'
  customColors: { ...DEFAULT_CUSTOM_COLORS },
  fontSize: 'normal', // 'normal' | 'medium' | 'large' | 'xlarge'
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
  let saved = { ...DEFAULT_SETTINGS, customColors: { ...DEFAULT_CUSTOM_COLORS } };
  let hadSavedCustomColors = false;

  try {
    const rawV3 = localStorage.getItem(TV_SETTINGS_STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      hadSavedCustomColors = Boolean(parsed?.customColors);
      saved = { ...DEFAULT_SETTINGS, ...parsed };
    } else {
      const rawLegacy = localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
      if (rawLegacy) {
        const parsedLegacy = JSON.parse(rawLegacy);
        hadSavedCustomColors = Boolean(parsedLegacy?.customColors);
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

  // Migração suave se existiam configurações antigas apenas com themeId
  if (!hadSavedCustomColors && saved.themeId && TV_THEMES[saved.themeId]) {
    const seeded = getStaticThemeCinemaPalette(saved.themeId);
    saved.customColors = {
      bg: seeded.bg,
      pill: seeded.pill,
      sticker: seeded.sticker,
    };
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
    const letra = params.get('letra');
    if (letra && TV_FONT_SCALES[letra]) saved.fontSize = letra;
  }

  if (!TV_THEMES[saved.themeId]) saved.themeId = DEFAULT_SETTINGS.themeId;
  if (!TV_FONT_SCALES[saved.fontSize]) saved.fontSize = DEFAULT_SETTINGS.fontSize;
  saved.customColors = normalizeCustomColors(saved.customColors);
  return saved;
}

export default function CarouselMenu() {
  const isFixedScreen = useMemo(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('fixo') === '1',
    []
  );

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [settings, setSettings] = useState(loadInitialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [scene, setScene] = useState(loadInitialScene);
  const {
    slideIndex,
    activeItemIndex,
    cinemaFlatIndex,
    gridSlideIndex,
    isPlaying,
    manualTick,
  } = scene;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsDimmed, setControlsDimmed] = useState(false);
  const [syncStatus, setSyncStatus] = useState('local');
  const [leaderState, setLeaderState] = useState(() => tvSyncService.getLeaderState());

  const handlePublishPlaylist = useCallback((nextMusicState) => {
    tvSyncService.publishPlaylist(nextMusicState);
  }, []);

  const music = useYouTubeMusic({ onSyncPublish: handlePublishPlaylist });

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const sceneRef = useRef(scene);
  sceneRef.current = scene;

  const musicRef = useRef(music);
  musicRef.current = music;

  const fetchMenuRef = useRef(null);

  const updateScene = useCallback(
    (updater, { sync = true } = {}) => {
      const prev = sceneRef.current;
      const patch = typeof updater === 'function' ? updater(prev) : updater;
      if (!patch || typeof patch !== 'object') return prev;
      const next = { ...prev, ...patch };
      sceneRef.current = next;
      setScene(next);
      try {
        window.sessionStorage.setItem(TV_SCENE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora erro de persistência de cena
      }
      if (sync && !isFixedScreen) {
        tvSyncService.publishScene(next);
      }
      return next;
    },
    [isFixedScreen]
  );

  const updateSettings = useCallback(
    (patch, scenePatch = null) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      try {
        localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora erro de persistência
      }

      let derivedScenePatch = scenePatch;
      if (!derivedScenePatch && ('enabledCategories' in patch || 'showFestiveSlide' in patch)) {
        const curr = sceneRef.current;
        if ('enabledCategories' in patch) {
          derivedScenePatch = {
            slideIndex: 0,
            activeItemIndex: 0,
            cinemaFlatIndex: 0,
            gridSlideIndex: 0,
            manualTick: curr.manualTick + 1,
          };
        }
      } else if (!derivedScenePatch && 'layout' in patch) {
        derivedScenePatch = {
          manualTick: sceneRef.current.manualTick + 1,
        };
      }

      let nextScene = null;
      if (derivedScenePatch) {
        nextScene = { ...sceneRef.current, ...derivedScenePatch };
        sceneRef.current = nextScene;
        setScene(nextScene);
        try {
          window.sessionStorage.setItem(TV_SCENE_STORAGE_KEY, JSON.stringify(nextScene));
        } catch {
          // Ignora erro de sessionStorage
        }
      }

      if (!isFixedScreen) {
        tvSyncService.publishSettings(
          next,
          nextScene ? { scene: nextScene } : undefined
        );
      }
    },
    [isFixedScreen]
  );

  const resetDefaults = useCallback(() => {
    updateSettings(
      { ...DEFAULT_SETTINGS },
      {
        ...INITIAL_SCENE,
        manualTick: sceneRef.current.manualTick + 1,
      }
    );
  }, [updateSettings]);

  // Informa os pares quando um utilizador abre/fecha as configurações para pausar avanços automáticos
  useEffect(() => {
    if (isFixedScreen) return;
    tvSyncService.setEditing(settingsOpen);
    return () => tvSyncService.setEditing(false);
  }, [settingsOpen, isFixedScreen]);

  // Sincronização total em tempo real entre todas as telas (cenas, cores, formato e playlist)
  useEffect(() => {
    return tvSyncService.subscribe(
      {
        onSettingsChange: (remoteSettings) => {
          if (isFixedScreen) return;
          const safeTheme = TV_THEMES[remoteSettings.themeId]
            ? remoteSettings.themeId
            : DEFAULT_SETTINGS.themeId;
          const safeFontSize = TV_FONT_SCALES[remoteSettings.fontSize]
            ? remoteSettings.fontSize
            : DEFAULT_SETTINGS.fontSize;
          const merged = {
            ...DEFAULT_SETTINGS,
            ...remoteSettings,
            themeId: safeTheme,
            fontSize: safeFontSize,
            customColors: normalizeCustomColors(remoteSettings.customColors),
          };
          settingsRef.current = merged;
          setSettings(merged);
        },
        onSceneChange: (remoteScene) => {
          if (isFixedScreen) return;
          const mergedScene = {
            ...INITIAL_SCENE,
            ...remoteScene,
          };
          sceneRef.current = mergedScene;
          setScene(mergedScene);
        },
        onPlaylistChange: (remotePlaylist) => {
          musicRef.current.applyRemotePlaylist(remotePlaylist);
        },
        onMenuRefresh: () => {
          fetchMenuRef.current?.(true);
        },
        getSnapshot: () => ({
          settings: settingsRef.current,
          scene: sceneRef.current,
          music: {
            tracks: musicRef.current.tracks,
            activeTrackId: musicRef.current.activeTrack?.id,
            ytPlaylistIndex: musicRef.current.ytPlaylistIndex,
            isShuffled: musicRef.current.isShuffled,
            wantAutoPlay: musicRef.current.wantAutoPlay,
          },
        }),
        onStatusChange: (status) => {
          setSyncStatus(status);
        },
        onLeaderChange: (nextLeader) => {
          setLeaderState(nextLeader);
        },
      },
      { passive: isFixedScreen }
    );
  }, [isFixedScreen]);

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

    fetchMenuRef.current = fetchMenu;
    fetchMenu(false);

    const unsubscribe = menuService.subscribeToChanges(() => fetchMenu(true));
    const pollTimer = setInterval(() => fetchMenu(true), 30000);

    return () => {
      active = false;
      fetchMenuRef.current = null;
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

  // Mantém índices dentro dos limites após atualizações ao vivo (com ligeiro atraso para evitar conflito com pacotes remotos)
  useEffect(() => {
    if (loading || error) return undefined;
    const patch = {};
    if (slides.length > 0 && slideIndex >= slides.length) {
      patch.slideIndex = 0;
      patch.activeItemIndex = 0;
    }
    if (totalCinemaSteps > 0 && cinemaFlatIndex >= totalCinemaSteps) {
      patch.cinemaFlatIndex = 0;
    }
    if (totalGridSteps > 0 && gridSlideIndex >= totalGridSteps) {
      patch.gridSlideIndex = 0;
    }
    if (Object.keys(patch).length === 0) return undefined;

    const timer = setTimeout(() => {
      updateScene(patch, { sync: leaderState.isLeader && !isFixedScreen });
    }, 240);
    return () => clearTimeout(timer);
  }, [
    loading,
    error,
    slides.length,
    slideIndex,
    totalCinemaSteps,
    cinemaFlatIndex,
    totalGridSteps,
    gridSlideIndex,
    leaderState.isLeader,
    isFixedScreen,
    updateScene,
  ]);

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

  const customPalette = useMemo(
    () => buildCustomPalette(settings.customColors),
    [settings.customColors]
  );

  const isColorPaused =
    Boolean(settings.lockedColorCategory) ||
    ((isCinemaMode || isGridMode) && !settings.autoColorChange);

  const activeDynamicPalette = useMemo(() => {
    if (settings.lockedColorCategory) {
      return getCinemaPalette(settings.lockedColorCategory);
    }
    if (!settings.autoColorChange) {
      return customPalette;
    }
    return getCinemaPalette(currentDynamicColorCategory);
  }, [
    settings.autoColorChange,
    settings.lockedColorCategory,
    customPalette,
    currentDynamicColorCategory,
  ]);

  const theme = isFestiveActive
    ? buildCinemaTheme(FESTIVE_PALETTE)
    : settings.lockedColorCategory
      ? buildCinemaTheme(activeDynamicPalette)
      : (isCinemaMode || isGridMode) && settings.autoColorChange
        ? buildCinemaTheme(activeDynamicPalette)
        : buildCinemaTheme(customPalette);

  // Navegação do Carrossel (qualquer ação manual ou automática do líder sincroniza todas as TVs)
  const goNextItem = useCallback(
    ({ manual = false } = {}) => {
      const curr = sceneRef.current;
      const tickPatch = manual ? { manualTick: curr.manualTick + 1 } : {};
      const layout = settingsRef.current.layout;

      if (layout === 'cinema') {
        if (totalCinemaSteps === 0) return;
        updateScene({
          cinemaFlatIndex: (curr.cinemaFlatIndex + 1) % totalCinemaSteps,
          ...tickPatch,
        });
        return;
      }
      if (layout === 'grid') {
        if (totalGridSteps === 0) return;
        updateScene({
          gridSlideIndex: (curr.gridSlideIndex + 1) % totalGridSteps,
          ...tickPatch,
        });
        return;
      }

      if (slides.length === 0) return;
      const safeSlideIdx = Math.min(curr.slideIndex, slides.length - 1);
      const slide = slides[safeSlideIdx] || slides[0];
      if (curr.activeItemIndex + 1 < slide.items.length) {
        updateScene({
          slideIndex: safeSlideIdx,
          activeItemIndex: curr.activeItemIndex + 1,
          ...tickPatch,
        });
      } else {
        updateScene({
          slideIndex: (safeSlideIdx + 1) % slides.length,
          activeItemIndex: 0,
          ...tickPatch,
        });
      }
    },
    [totalCinemaSteps, totalGridSteps, slides, updateScene]
  );

  const goPrevItem = useCallback(
    ({ manual = false } = {}) => {
      const curr = sceneRef.current;
      const tickPatch = manual ? { manualTick: curr.manualTick + 1 } : {};
      const layout = settingsRef.current.layout;

      if (layout === 'cinema') {
        if (totalCinemaSteps === 0) return;
        updateScene({
          cinemaFlatIndex: (curr.cinemaFlatIndex - 1 + totalCinemaSteps) % totalCinemaSteps,
          ...tickPatch,
        });
        return;
      }
      if (layout === 'grid') {
        if (totalGridSteps === 0) return;
        updateScene({
          gridSlideIndex: (curr.gridSlideIndex - 1 + totalGridSteps) % totalGridSteps,
          ...tickPatch,
        });
        return;
      }

      if (slides.length === 0) return;
      const safeSlideIdx = Math.min(curr.slideIndex, slides.length - 1);
      if (curr.activeItemIndex > 0) {
        updateScene({
          slideIndex: safeSlideIdx,
          activeItemIndex: curr.activeItemIndex - 1,
          ...tickPatch,
        });
      } else {
        const prevIdx = (safeSlideIdx - 1 + slides.length) % slides.length;
        updateScene({
          slideIndex: prevIdx,
          activeItemIndex: Math.max(0, slides[prevIdx].items.length - 1),
          ...tickPatch,
        });
      }
    },
    [totalCinemaSteps, totalGridSteps, slides, updateScene]
  );

  const goNextSlide = useCallback(() => {
    const layout = settingsRef.current.layout;
    if (layout === 'cinema' || layout === 'grid') {
      goNextItem({ manual: true });
      return;
    }
    if (slides.length === 0) return;
    const curr = sceneRef.current;
    const safeSlideIdx = Math.min(curr.slideIndex, slides.length - 1);
    updateScene({
      slideIndex: (safeSlideIdx + 1) % slides.length,
      activeItemIndex: 0,
      manualTick: curr.manualTick + 1,
    });
  }, [goNextItem, slides.length, updateScene]);

  const goPrevSlide = useCallback(() => {
    const layout = settingsRef.current.layout;
    if (layout === 'cinema' || layout === 'grid') {
      goPrevItem({ manual: true });
      return;
    }
    if (slides.length === 0) return;
    const curr = sceneRef.current;
    const safeSlideIdx = Math.min(curr.slideIndex, slides.length - 1);
    updateScene({
      slideIndex: (safeSlideIdx - 1 + slides.length) % slides.length,
      activeItemIndex: 0,
      manualTick: curr.manualTick + 1,
    });
  }, [goPrevItem, slides.length, updateScene]);

  const handlePreviewFestive = useCallback(() => {
    const curr = sceneRef.current;
    const layout = settingsRef.current.layout;
    let scenePatch = { manualTick: curr.manualTick + 1 };

    if (layout === 'cinema' && cinemaItems.length > 0) {
      scenePatch = { cinemaFlatIndex: cinemaItems.length, manualTick: curr.manualTick + 1 };
    } else if (layout === 'grid' && gridSlides.length > 0) {
      scenePatch = { gridSlideIndex: gridSlides.length, manualTick: curr.manualTick + 1 };
    } else if (baseSlides.length > 0) {
      scenePatch = {
        slideIndex: baseSlides.length,
        activeItemIndex: 0,
        manualTick: curr.manualTick + 1,
      };
    }

    updateSettings({ showFestiveSlide: true }, scenePatch);
  }, [cinemaItems.length, gridSlides.length, baseSlides.length, updateSettings]);

  const gridPageSeconds = Math.max(settings.intervalSeconds * 2, 10);
  const festiveDurationSeconds = Math.max(settings.intervalSeconds * 2, 10);

  // Temporizador automático conduzido pela tela líder para evitar conflitos e manter cenas & cores idênticas
  useEffect(() => {
    if (
      !isPlaying ||
      settingsOpen ||
      loading ||
      error ||
      (!isFixedScreen && (!leaderState.isLeader || leaderState.anyEditing))
    ) {
      return undefined;
    }

    const totalCount =
      settings.layout === 'cinema'
        ? totalCinemaSteps
        : settings.layout === 'grid'
          ? totalGridSteps
          : slides.length;
    if (totalCount === 0) return undefined;

    const delayMs = isFestiveActive
      ? festiveDurationSeconds * 1000
      : settings.layout === 'grid'
        ? gridPageSeconds * 1000
        : settings.intervalSeconds * 1000;

    const timeout = setTimeout(() => {
      goNextItem({ manual: false });
    }, delayMs);

    return () => clearTimeout(timeout);
  }, [
    isPlaying,
    settingsOpen,
    loading,
    error,
    isFixedScreen,
    leaderState.isLeader,
    leaderState.anyEditing,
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
        goNextItem({ manual: true });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevItem({ manual: true });
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        goNextSlide();
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        goPrevSlide();
      } else if (e.key === ' ') {
        e.preventDefault();
        updateScene((prev) => ({ isPlaying: !prev.isPlaying }));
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
    updateScene,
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
    updateSettings(
      { layout: nextLayout },
      { manualTick: sceneRef.current.manualTick + 1 }
    );
  }, [settings.layout, updateSettings]);

  return (
    <div
      style={{ ...theme.stageStyle, ...getFontScaleVars(settings.fontSize) }}
      className={`tv-stage-screen flex min-h-screen flex-col transition-colors duration-1000 ease-out lg:h-screen lg:overflow-hidden ${theme.textPrimary}`}
    >
      {/* Cabeçalho TV Limpo (pode ser omitido para ecrã completo) */}
      {!settings.hideHeader ? (
        <CarouselHeader
          theme={theme}
          isPlaying={isPlaying}
          onTogglePlay={() => updateScene((prev) => ({ isPlaying: !prev.isPlaying }))}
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
              updateScene((prev) => ({
                cinemaFlatIndex: idx,
                manualTick: prev.manualTick + 1,
              }));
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
              updateScene((prev) => ({
                activeItemIndex: idx,
                manualTick: prev.manualTick + 1,
              }));
            }}
            theme={theme}
            intervalSeconds={settings.intervalSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
            showQrBadge={settings.showQrBadge}
            qrListaUrl={qrListaUrl}
          />
        )}
      </main>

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
        onPreviewFestive={handlePreviewFestive}
        syncStatus={syncStatus}
      />
    </div>
  );
}
