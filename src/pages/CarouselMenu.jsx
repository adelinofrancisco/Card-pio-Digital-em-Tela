import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2, UtensilsCrossed, Volume2 } from 'lucide-react';
import CarouselAnnouncementSlide from '../components/carousel/CarouselAnnouncementSlide';
import CarouselShowcaseSlide from '../components/carousel/CarouselShowcaseSlide';
import CarouselCinemaSlide from '../components/carousel/CarouselCinemaSlide';
import CarouselGridSlide from '../components/carousel/CarouselGridSlide';
import CarouselFestiveSlide from '../components/carousel/CarouselFestiveSlide';
import useYouTubeMusic from '../hooks/useYouTubeMusic';
import { getPublicAppUrl } from '../lib/formatters';
import { menuService } from '../lib/supabaseClient';
import {
  pickSyncScene,
  TV_SCENE_STORAGE_KEY,
  TV_SETTINGS_STORAGE_KEY,
  tvSyncService,
} from '../lib/tvSyncService';
import {
  buildAllTvLayoutData,
  buildCinemaTheme,
  buildCustomPalette,
  DEFAULT_TV_SETTINGS,
  FESTIVE_PALETTE,
  getCinemaPalette,
  getFontScaleVars,
  loadSavedTvSettings,
  normalizeTvSettings,
  TV_INITIAL_SCENE,
} from '../lib/tvThemes';

function loadInitialScene() {
  if (typeof window === 'undefined') return { ...TV_INITIAL_SCENE };
  try {
    const raw = window.sessionStorage.getItem(TV_SCENE_STORAGE_KEY);
    if (raw) {
      const clean = pickSyncScene(JSON.parse(raw));
      if (clean) return { ...clean, isPlaying: true };
    }
  } catch {
    // Ignora erro de sessionStorage
  }
  return { ...TV_INITIAL_SCENE };
}

/**
 * Ecrã público de TV só-leitura (todas as configurações ficam protegidas dentro do /admin).
 */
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

  const [settings, setSettings] = useState(() =>
    loadSavedTvSettings(TV_SETTINGS_STORAGE_KEY, { applyUrlParams: true })
  );

  const [scene, setScene] = useState(loadInitialScene);
  const {
    slideIndex,
    activeItemIndex,
    cinemaFlatIndex,
    gridSlideIndex,
    isPlaying,
    manualTick,
  } = scene;

  const [leaderState, setLeaderState] = useState(() => tvSyncService.getLeaderState());

  const handlePublishPlaylist = useCallback((nextMusicState) => {
    tvSyncService.publishPlaylist(nextMusicState);
  }, []);

  const handlePublishMusicProgress = useCallback((progressState) => {
    tvSyncService.publishMusicProgress(progressState);
  }, []);

  const music = useYouTubeMusic({
    onSyncPublish: handlePublishPlaylist,
    onSyncProgress: handlePublishMusicProgress,
    attachPlayer: true,
  });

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

  // Recebe configurações, cenas, playlist e atualizações do /admin em tempo real
  useEffect(() => {
    return tvSyncService.subscribe(
      {
        onSettingsChange: (remoteSettings) => {
          if (isFixedScreen) return;
          const merged = normalizeTvSettings(remoteSettings, DEFAULT_TV_SETTINGS);
          settingsRef.current = merged;
          setSettings(merged);
        },
        onSceneChange: (remoteScene) => {
          if (isFixedScreen) return;
          const mergedScene = {
            ...TV_INITIAL_SCENE,
            ...remoteScene,
          };
          sceneRef.current = mergedScene;
          setScene(mergedScene);
        },
        onPlaylistChange: (remotePlaylist) => {
          musicRef.current.applyRemotePlaylist(remotePlaylist);
        },
        onMusicCommand: (command) => {
          musicRef.current.applyRemoteCommand(command);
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
            volume: musicRef.current.volume,
            isMuted: musicRef.current.isMuted,
          },
        }),
        onLeaderChange: (nextLeader) => {
          setLeaderState(nextLeader);
        },
      },
      { passive: isFixedScreen }
    );
  }, [isFixedScreen]);

  // Carregamento inicial + sincronização ao vivo dos itens do menu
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

  const {
    slides,
    gridSlides,
    cinemaItems,
    hasFestiveStep,
    totalCinemaSteps,
    totalGridSteps,
  } = useMemo(() => buildAllTvLayoutData(items, settings), [items, settings]);

  // Mantém índices dentro dos limites após atualizações ao vivo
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
      const curr = sceneRef.current;
      const stale =
        (slides.length > 0 && curr.slideIndex >= slides.length) ||
        (totalCinemaSteps > 0 && curr.cinemaFlatIndex >= totalCinemaSteps) ||
        (totalGridSteps > 0 && curr.gridSlideIndex >= totalGridSteps);
      if (!stale) return;
      updateScene(patch, { sync: isFixedScreen || leaderState.isLeader });
    }, 350);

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

  const goNextItem = useCallback(() => {
    const curr = sceneRef.current;
    const layout = settingsRef.current.layout;

    if (layout === 'cinema') {
      if (totalCinemaSteps === 0) return;
      updateScene({ cinemaFlatIndex: (curr.cinemaFlatIndex + 1) % totalCinemaSteps });
      return;
    }
    if (layout === 'grid') {
      if (totalGridSteps === 0) return;
      updateScene({ gridSlideIndex: (curr.gridSlideIndex + 1) % totalGridSteps });
      return;
    }

    if (slides.length === 0) return;
    const safeSlideIdx = Math.min(curr.slideIndex, slides.length - 1);
    const slide = slides[safeSlideIdx] || slides[0];
    if (curr.activeItemIndex + 1 < slide.items.length) {
      updateScene({ slideIndex: safeSlideIdx, activeItemIndex: curr.activeItemIndex + 1 });
    } else {
      updateScene({
        slideIndex: (safeSlideIdx + 1) % slides.length,
        activeItemIndex: 0,
      });
    }
  }, [totalCinemaSteps, totalGridSteps, slides, updateScene]);

  const gridPageSeconds = Math.max(2, Number(settings.gridIntervalSeconds) || 6);
  const festiveDurationSeconds = Math.max(3, Number(settings.gridIntervalSeconds) || 8);

  // Temporizador automático conduzido pela tela líder, com watchdog de segurança para seguidores
  useEffect(() => {
    if (!isPlaying || loading || error) {
      return undefined;
    }

    const totalCount =
      settings.layout === 'cinema'
        ? totalCinemaSteps
        : settings.layout === 'grid'
          ? totalGridSteps
          : slides.length;
    if (totalCount === 0) return undefined;

    const baseDelayMs = isFestiveActive
      ? festiveDurationSeconds * 1000
      : settings.layout === 'grid'
        ? gridPageSeconds * 1000
        : settings.intervalSeconds * 1000;

    // Se outra aba for líder, mantém um fallback caso a aba líder adormeça ou fique presa
    const delayMs =
      isFixedScreen || leaderState.isLeader ? baseDelayMs : baseDelayMs + 1800;

    const timeout = setTimeout(() => {
      goNextItem();
    }, delayMs);

    return () => clearTimeout(timeout);
  }, [
    isPlaying,
    loading,
    error,
    isFixedScreen,
    leaderState.isLeader,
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

  // Tecla F apenas alterna tela cheia localmente sem alterar configurações partilhadas
  useEffect(() => {
    const onKeyDown = async (e) => {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        try {
          if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          } else {
            await document.exitFullscreen();
          }
        } catch {
          // Alguns browsers restringem Fullscreen API
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const progressBarConfig = useMemo(
    () => ({
      show: settings.showProgressBar !== false,
      speed: settings.progressBarSpeed ?? 1,
      easing: settings.progressBarEasing || 'linear',
    }),
    [settings.showProgressBar, settings.progressBarSpeed, settings.progressBarEasing]
  );

  const qrListaUrl = useMemo(() => getPublicAppUrl('/lista'), []);
  const activeAnnouncement = useMemo(() => {
    if (!settings.activeAnnouncementId || settings.activeAnnouncementId === 'natal') {
      return null;
    }
    return (
      (settings.announcements || []).find((a) => a.id === settings.activeAnnouncementId) || null
    );
  }, [settings.activeAnnouncementId, settings.announcements]);
  const timerKey = `${settings.layout}-${slideIndex}-${activeItemIndex}-${cinemaFlatIndex}-${gridSlideIndex}-${manualTick}-${settings.intervalSeconds}-${gridPageSeconds}-${settings.progressBarSpeed ?? 1}-${settings.progressBarEasing || 'linear'}-${settings.activeAnnouncementId || 'natal'}-${settings.festiveText?.headline || ''}-${settings.festiveText?.message?.length || 0}`;

  return (
    <div
      style={{ ...theme.stageStyle, ...getFontScaleVars(settings.fontSize) }}
      className={`tv-stage-screen flex min-h-screen flex-col transition-colors duration-1000 ease-out lg:h-screen lg:overflow-hidden ${theme.textPrimary}`}
    >
      {/* Palco Principal Full-Screen (sem barra de controlos exposta ao público) */}
      <main
        className={`mx-auto flex w-full flex-1 min-h-0 flex-col ${
          isFestiveActive
            ? 'max-w-none px-0 py-0'
            : isCinemaMode
              ? 'tv-cinema-shell px-4 py-3 sm:px-8 sm:py-4'
              : 'tv-shell-width px-3 py-3 sm:px-5 sm:py-4 lg:py-[clamp(10px,1.5vh,28px)]'
        }`}
      >
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-amber-400" />
            <p className={`text-sm font-semibold ${theme.textSecondary}`}>
              A preparar o Menu Carrossel da 4E&amp;F, Lda...
            </p>
          </div>
        ) : error ? (
          <div className="m-auto max-w-md rounded-2xl border border-red-500/40 bg-red-950/60 p-6 text-center">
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
          </div>
        ) : isFestiveActive ? (
          activeAnnouncement ? (
            <CarouselAnnouncementSlide
              announcement={activeAnnouncement}
              durationSeconds={festiveDurationSeconds}
              isPlaying={isPlaying}
              timerKey={timerKey}
              showQrBadge={settings.showQrBadge}
              qrListaUrl={qrListaUrl}
              progressBarConfig={progressBarConfig}
            />
          ) : (
            <CarouselFestiveSlide
              durationSeconds={festiveDurationSeconds}
              isPlaying={isPlaying}
              timerKey={timerKey}
              progressBarConfig={progressBarConfig}
              festiveText={settings.festiveText}
            />
          )
        ) : settings.layout === 'cinema' ? (
          <CarouselCinemaSlide
            items={cinemaItems}
            activeFlatIndex={cinemaFlatIndex}
            intervalSeconds={settings.intervalSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
            showQrBadge={settings.showQrBadge}
            qrListaUrl={qrListaUrl}
            paletteOverride={activeDynamicPalette}
            progressBarConfig={progressBarConfig}
          />
        ) : settings.layout === 'grid' ? (
          <CarouselGridSlide
            slides={gridSlides}
            slideIndex={gridSlideIndex}
            theme={theme}
            pageSeconds={gridPageSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
            progressBarConfig={progressBarConfig}
          />
        ) : (
          <CarouselShowcaseSlide
            slide={currentSlide}
            activeItemIndex={activeItemIndex}
            theme={theme}
            intervalSeconds={settings.intervalSeconds}
            isPlaying={isPlaying}
            timerKey={timerKey}
            showQrBadge={settings.showQrBadge}
            qrListaUrl={qrListaUrl}
            progressBarConfig={progressBarConfig}
          />
        )}
      </main>

      {/* Botão discreto apenas para desbloquear áudio na TV quando o browser bloqueia autoplay */}
      {music.autoplayBlocked && (
        <button
          type="button"
          onClick={music.unblockLocalAudio}
          className="fixed bottom-4 left-4 z-40 inline-flex animate-pulse items-center gap-2 rounded-full border border-amber-300 bg-stone-950/90 px-4 py-2 text-xs font-extrabold text-amber-300 shadow-2xl backdrop-blur hover:bg-stone-900"
        >
          <Volume2 className="h-4 w-4" />
          <span>Ativar som na TV</span>
        </button>
      )}

      {/* Host permanente do leitor YouTube IFrame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-1 right-1 -z-10 h-[120px] w-[200px] overflow-hidden opacity-[0.001] select-none"
      >
        <div ref={music.playerHostRef} />
      </div>
    </div>
  );
}
