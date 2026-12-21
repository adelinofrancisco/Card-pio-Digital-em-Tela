import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_YOUTUBE_TRACKS,
  fetchYouTubeTitle,
  getSavedYouTubeApiKey,
  loadYouTubeIframeApi,
  parseYouTubeInput,
  saveYouTubeApiKey,
  searchYouTubeCatalog,
  YOUTUBE_MUSIC_STORAGE_KEY,
} from '../lib/youtubeMusic';

const DEFAULT_MUSIC_STATE = {
  tracks: DEFAULT_YOUTUBE_TRACKS,
  activeTrackId: DEFAULT_YOUTUBE_TRACKS[0].id,
  ytPlaylistIndex: 0,
  volume: 55,
  isMuted: false,
  isShuffled: true,
  wantAutoPlay: false,
};

function loadSavedMusicState() {
  try {
    const raw = localStorage.getItem(YOUTUBE_MUSIC_STORAGE_KEY);
    if (!raw) return DEFAULT_MUSIC_STATE;
    const parsed = JSON.parse(raw);
    const tracks =
      Array.isArray(parsed.tracks) && parsed.tracks.length > 0
        ? parsed.tracks.filter((t) => t && t.ytId && t.kind)
        : DEFAULT_YOUTUBE_TRACKS;
    const safeTracks = tracks.length > 0 ? tracks : DEFAULT_YOUTUBE_TRACKS;
    const hasActive = safeTracks.some((t) => t.id === parsed.activeTrackId);

    return {
      tracks: safeTracks,
      activeTrackId: hasActive ? parsed.activeTrackId : safeTracks[0].id,
      ytPlaylistIndex: Math.max(0, Math.floor(Number(parsed.ytPlaylistIndex) || 0)),
      volume:
        typeof parsed.volume === 'number'
          ? Math.min(100, Math.max(0, Math.round(parsed.volume)))
          : DEFAULT_MUSIC_STATE.volume,
      isMuted: Boolean(parsed.isMuted),
      isShuffled: parsed.isShuffled !== false,
      wantAutoPlay: Boolean(parsed.wantAutoPlay),
    };
  } catch {
    return DEFAULT_MUSIC_STATE;
  }
}

function getYoutubeErrorMessage(code) {
  if (code === 101 || code === 150) {
    return 'Este vídeo bloqueia reprodução noutros sites. A tentar outro...';
  }
  if (code === 100) {
    return 'Vídeo ou playlist indisponível ou privado no YouTube.';
  }
  if (code === 2) {
    return 'Identificador do vídeo inválido no YouTube.';
  }
  return 'Não foi possível reproduzir esta faixa do YouTube.';
}

const INITIAL_PROGRESS_STATE = {
  trackId: '',
  title: '',
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  isLive: false,
  autoplayBlocked: false,
  errorMessage: '',
  updatedAt: 0,
};

export default function useYouTubeMusic({
  onSyncPublish,
  onSyncProgress,
  onSyncCommand,
  attachPlayer = true,
} = {}) {
  const [savedState, setSavedState] = useState(loadSavedMusicState);
  const [isApiReady, setIsApiReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [liveTrackTitle, setLiveTrackTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [addingTrack, setAddingTrack] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(INITIAL_PROGRESS_STATE);

  const [apiKey, setApiKey] = useState(getSavedYouTubeApiKey);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const hasEnvApiKey = Boolean(String(import.meta.env?.VITE_YOUTUBE_API_KEY || '').trim());

  const playerHostRef = useRef(null);
  const playerRef = useRef(null);
  const ytApiRef = useRef(null);
  const onSyncPublishRef = useRef(onSyncPublish);
  const onSyncProgressRef = useRef(onSyncProgress);
  const onSyncCommandRef = useRef(onSyncCommand);
  const stateRef = useRef(savedState);
  const wantPlayRef = useRef(savedState.wantAutoPlay);
  const lastTrackSyncAtRef = useRef(0);
  const remoteApplyAtRef = useRef(0);
  const loadedKeyRef = useRef('');
  const consecutiveFailuresRef = useRef(0);
  const playedHistoryRef = useRef(new Set([savedState.activeTrackId]));
  const autoplayCheckTimerRef = useRef(null);
  const isPlayingRef = useRef(false);
  const autoplayBlockedRef = useRef(false);
  const errorMessageRef = useRef('');

  onSyncPublishRef.current = onSyncPublish;
  onSyncProgressRef.current = onSyncProgress;
  onSyncCommandRef.current = onSyncCommand;
  stateRef.current = savedState;
  isPlayingRef.current = isPlaying;
  autoplayBlockedRef.current = autoplayBlocked;
  errorMessageRef.current = errorMessage;

  const activeTrack =
    savedState.tracks.find((t) => t.id === savedState.activeTrackId) || savedState.tracks[0];

  const emitProgressSnapshot = useCallback(
    (playerOverride = null, flagsOverride = {}) => {
      if (!attachPlayer) return;
      const target = playerOverride || playerRef.current;
      const currTrack =
        stateRef.current.tracks.find((t) => t.id === stateRef.current.activeTrackId) ||
        stateRef.current.tracks[0];

      let rawCurrent = 0;
      let rawDuration = 0;
      let videoData = null;

      if (target) {
        try {
          rawCurrent = Number(target.getCurrentTime?.()) || 0;
          rawDuration = Number(target.getDuration?.()) || 0;
          videoData = target.getVideoData?.() || null;
        } catch {
          // Ignora enquanto player transita
        }
      }

      const safeDuration = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 0;
      const safeCurrent =
        Number.isFinite(rawCurrent) && rawCurrent > 0
          ? safeDuration > 0
            ? Math.min(rawCurrent, safeDuration)
            : rawCurrent
          : 0;
      const isLive = Boolean(videoData?.isLive) || safeDuration === 0;
      const snap = {
        trackId: currTrack?.id || '',
        title: videoData?.title || currTrack?.title || '',
        currentTime: safeCurrent,
        duration: safeDuration,
        isPlaying:
          typeof flagsOverride.isPlaying === 'boolean'
            ? flagsOverride.isPlaying
            : isPlayingRef.current,
        isLive,
        autoplayBlocked:
          typeof flagsOverride.autoplayBlocked === 'boolean'
            ? flagsOverride.autoplayBlocked
            : autoplayBlockedRef.current,
        errorMessage:
          typeof flagsOverride.errorMessage === 'string'
            ? flagsOverride.errorMessage
            : errorMessageRef.current,
        updatedAt: Date.now(),
      };

      setPlaybackProgress(snap);
      onSyncProgressRef.current?.(snap);
    },
    [attachPlayer]
  );

  const scheduleAutoplayCheck = useCallback((player) => {
    clearTimeout(autoplayCheckTimerRef.current);
    const verify = (allowRetry) => {
      const YT = ytApiRef.current;
      if (!playerRef.current || !YT) return;
      const target = player || playerRef.current;
      try {
        const st = target.getPlayerState?.();
        if (wantPlayRef.current && st !== YT.PlayerState.PLAYING) {
          if (st === YT.PlayerState.BUFFERING && allowRetry) {
            autoplayCheckTimerRef.current = setTimeout(() => verify(false), 2600);
            return;
          }
          setAutoplayBlocked(true);
          setIsPlaying(false);
          autoplayBlockedRef.current = true;
          isPlayingRef.current = false;
          emitProgressSnapshot(target, { isPlaying: false, autoplayBlocked: true });
        }
      } catch {
        // Ignora se player não estiver pronto
      }
    };
    autoplayCheckTimerRef.current = setTimeout(() => verify(true), 1800);
  }, [emitProgressSnapshot]);

  const persistState = useCallback((updater, { sync = true } = {}) => {
    const prev = stateRef.current;
    const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    stateRef.current = next;
    setSavedState(next);
    try {
      localStorage.setItem(YOUTUBE_MUSIC_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignora erro de persistência local
    }
    if (sync) {
      onSyncPublishRef.current?.(next);
    }
    return next;
  }, []);

  const loadTrackIntoPlayer = useCallback((player, track, shouldPlay, playlistIndex = 0) => {
    if (!player || !track) return;
    setErrorMessage('');
    setLiveTrackTitle('');
    const safeIdx = Math.max(0, Math.floor(Number(playlistIndex) || 0));
    loadedKeyRef.current = `${track.kind}:${track.ytId}:${safeIdx}`;

    try {
      if (track.kind === 'playlist') {
        const listPayload = {
          listType: 'playlist',
          list: track.ytId,
          index: safeIdx,
        };
        if (shouldPlay) {
          player.loadPlaylist(listPayload);
        } else {
          player.cuePlaylist(listPayload);
        }
        if (typeof player.setShuffle === 'function') {
          player.setShuffle(stateRef.current.isShuffled);
        }
        if (typeof player.setLoop === 'function') {
          player.setLoop(true);
        }
      } else if (shouldPlay) {
        player.loadVideoById(track.ytId);
      } else {
        player.cueVideoById(track.ytId);
      }
    } catch {
      // Ignora caso o iframe ainda esteja em transição
    }
  }, []);

  const pickNextTrack = useCallback((tracks, currentId, shuffled) => {
    if (tracks.length <= 1) return tracks[0];
    const currentIdx = tracks.findIndex((t) => t.id === currentId);

    if (!shuffled) {
      return tracks[(currentIdx + 1) % tracks.length];
    }

    // Garante que todas as faixas da fila toquem antes de repetir
    let candidates = tracks.filter(
      (t) => t.id !== currentId && !playedHistoryRef.current.has(t.id)
    );
    if (candidates.length === 0) {
      playedHistoryRef.current = new Set([currentId]);
      candidates = tracks.filter((t) => t.id !== currentId);
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || tracks[0];
    playedHistoryRef.current.add(chosen.id);
    return chosen;
  }, []);

  const nextTrack = useCallback(
    (forcePlay) => {
      const { tracks, activeTrackId, isShuffled } = stateRef.current;
      if (tracks.length === 0) return;

      const player = playerRef.current;
      const current = tracks.find((t) => t.id === activeTrackId) || tracks[0];

      // Dentro de uma playlist multi-músicas do YouTube, avança para a próxima faixa (já embaralhada se shuffle ativo)
      if (current.kind === 'playlist' && player && typeof player.getPlaylist === 'function') {
        const ytList = player.getPlaylist();
        const ytIdx = player.getPlaylistIndex?.() ?? -1;
        if (Array.isArray(ytList) && ytList.length > 1 && ytIdx + 1 < ytList.length) {
          const nextIdx = ytIdx + 1;
          const shouldPlay = typeof forcePlay === 'boolean' ? forcePlay : wantPlayRef.current;
          lastTrackSyncAtRef.current = Date.now();
          wantPlayRef.current = shouldPlay;
          loadedKeyRef.current = `${current.kind}:${current.ytId}:${nextIdx}`;
          persistState({ ytPlaylistIndex: nextIdx, wantAutoPlay: shouldPlay });
          player.nextVideo();
          return;
        }
      }

      const nextItem = pickNextTrack(tracks, activeTrackId, isShuffled);
      const shouldPlay = typeof forcePlay === 'boolean' ? forcePlay : wantPlayRef.current;

      lastTrackSyncAtRef.current = Date.now();
      wantPlayRef.current = shouldPlay;
      persistState({ activeTrackId: nextItem.id, ytPlaylistIndex: 0, wantAutoPlay: shouldPlay });
      if (player) {
        loadTrackIntoPlayer(player, nextItem, shouldPlay, 0);
      }
    },
    [loadTrackIntoPlayer, persistState, pickNextTrack]
  );

  // Inicializa o motor oficial YouTube IFrame API (apenas nas telas que reproduzem áudio)
  useEffect(() => {
    if (!attachPlayer) return undefined;
    let cancelled = false;
    let instance = null;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !playerHostRef.current) return;
        ytApiRef.current = YT;

        const initial = stateRef.current;
        const initialTrack =
          initial.tracks.find((t) => t.id === initial.activeTrackId) || initial.tracks[0];

        const playerVars = {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        };

        if (initialTrack.kind === 'playlist') {
          playerVars.listType = 'playlist';
          playerVars.list = initialTrack.ytId;
          playerVars.index = Math.max(0, Number(initial.ytPlaylistIndex) || 0);
        }
        loadedKeyRef.current = `${initialTrack.kind}:${initialTrack.ytId}:${Math.max(0, Number(initial.ytPlaylistIndex) || 0)}`;

        instance = new YT.Player(playerHostRef.current, {
          width: '200',
          height: '120',
          videoId: initialTrack.kind === 'video' ? initialTrack.ytId : undefined,
          playerVars,
          events: {
            onReady: (event) => {
              if (cancelled) return;
              playerRef.current = event.target;
              setIsApiReady(true);

              try {
                const iframe = event.target.getIframe?.();
                if (iframe) {
                  iframe.tabIndex = -1;
                  iframe.setAttribute('aria-hidden', 'true');
                  iframe.title = 'Reprodutor de música ambiente YouTube';
                }

                const curr = stateRef.current;
                const currTrack =
                  curr.tracks.find((t) => t.id === curr.activeTrackId) || curr.tracks[0];
                const currKey = `${currTrack.kind}:${currTrack.ytId}:${Math.max(0, Number(curr.ytPlaylistIndex) || 0)}`;

                event.target.setVolume(curr.volume);
                if (curr.isMuted) {
                  event.target.mute();
                } else {
                  event.target.unMute();
                }

                if (currKey !== loadedKeyRef.current) {
                  loadTrackIntoPlayer(event.target, currTrack, Boolean(curr.wantAutoPlay), curr.ytPlaylistIndex);
                  if (curr.wantAutoPlay) {
                    scheduleAutoplayCheck(event.target);
                  }
                } else {
                  if (currTrack.kind === 'playlist' && typeof event.target.setShuffle === 'function') {
                    event.target.setShuffle(curr.isShuffled);
                  }

                  if (wantPlayRef.current) {
                    event.target.playVideo();
                    scheduleAutoplayCheck(event.target);
                  }
                }
              } catch {
                // Ignora se jogador desmontado
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const st = event.data;
              const YTState = YT.PlayerState;

              if (st === YTState.PLAYING) {
                consecutiveFailuresRef.current = 0;
                isPlayingRef.current = true;
                autoplayBlockedRef.current = false;
                errorMessageRef.current = '';
                setIsPlaying(true);
                setIsBuffering(false);
                setAutoplayBlocked(false);
                setErrorMessage('');
                const data = event.target.getVideoData?.();
                if (data?.title) setLiveTrackTitle(data.title);
                emitProgressSnapshot(event.target, {
                  isPlaying: true,
                  autoplayBlocked: false,
                  errorMessage: '',
                });
                const curr = stateRef.current;
                const currTrack =
                  curr.tracks.find((t) => t.id === curr.activeTrackId) || curr.tracks[0];
                if (
                  currTrack?.kind === 'playlist' &&
                  Date.now() - remoteApplyAtRef.current > 2000 &&
                  typeof event.target.getPlaylistIndex === 'function'
                ) {
                  const actualIdx = event.target.getPlaylistIndex();
                  if (
                    Number.isFinite(actualIdx) &&
                    actualIdx >= 0 &&
                    actualIdx !== curr.ytPlaylistIndex
                  ) {
                    loadedKeyRef.current = `${currTrack.kind}:${currTrack.ytId}:${actualIdx}`;
                    persistState({ ytPlaylistIndex: actualIdx });
                  }
                }
              } else if (st === YTState.BUFFERING) {
                if (wantPlayRef.current) {
                  setIsBuffering(true);
                }
              } else if (st === YTState.PAUSED) {
                isPlayingRef.current = false;
                setIsPlaying(false);
                setIsBuffering(false);
                emitProgressSnapshot(event.target, { isPlaying: false });
              } else if (st === YTState.CUED) {
                setIsBuffering(false);
                const data = event.target.getVideoData?.();
                if (data?.title) setLiveTrackTitle(data.title);
                emitProgressSnapshot(event.target, { isPlaying: false });
              } else if (st === YTState.ENDED) {
                setIsBuffering(false);
                const currentTracks = stateRef.current.tracks;
                if (currentTracks.length > 1) {
                  if (Date.now() - lastTrackSyncAtRef.current > 3500) {
                    nextTrack(true);
                  }
                } else {
                  try {
                    event.target.seekTo(0, true);
                    event.target.playVideo();
                  } catch {
                    // Ignora
                  }
                }
              }
            },
            onError: (event) => {
              if (cancelled) return;
              const msg = getYoutubeErrorMessage(event.data);
              isPlayingRef.current = false;
              errorMessageRef.current = msg;
              setIsBuffering(false);
              setIsPlaying(false);
              setErrorMessage(msg);
              emitProgressSnapshot(event.target, { isPlaying: false, errorMessage: msg });

              const total = stateRef.current.tracks.length;
              consecutiveFailuresRef.current += 1;
              if (
                total > 1 &&
                consecutiveFailuresRef.current < total &&
                wantPlayRef.current &&
                Date.now() - lastTrackSyncAtRef.current > 2000
              ) {
                nextTrack(true);
              }
            },
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(err?.message || 'Leitor do YouTube indisponível.');
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(autoplayCheckTimerRef.current);
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignora
        }
      } else if (instance && typeof instance.destroy === 'function') {
        try {
          instance.destroy();
        } catch {
          // Ignora
        }
      }
      playerRef.current = null;
    };
  }, [attachPlayer, loadTrackIntoPlayer, nextTrack, persistState, scheduleAutoplayCheck]);

  // Telemetria periódica do avanço real na TV (attachPlayer: true)
  useEffect(() => {
    if (!attachPlayer || !isApiReady || !isPlaying) return undefined;
    emitProgressSnapshot();
    const timer = setInterval(() => {
      emitProgressSnapshot();
    }, 1000);
    return () => clearInterval(timer);
  }, [attachPlayer, isApiReady, isPlaying, emitProgressSnapshot]);

  // Avanço suave no painel remoto (/admin) entre os broadcasts de 1s
  useEffect(() => {
    if (
      attachPlayer ||
      !savedState.wantAutoPlay ||
      !playbackProgress.isPlaying ||
      playbackProgress.isLive ||
      playbackProgress.duration <= 0
    ) {
      return undefined;
    }
    const timer = setInterval(() => {
      setPlaybackProgress((prev) => {
        if (!prev.isPlaying || prev.isLive || prev.duration <= 0) return prev;
        const nextSec = Math.min(prev.duration, prev.currentTime + 1);
        return { ...prev, currentTime: nextSec };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [
    attachPlayer,
    savedState.wantAutoPlay,
    playbackProgress.isPlaying,
    playbackProgress.isLive,
    playbackProgress.duration,
  ]);

  const unblockLocalAudio = useCallback(() => {
    const player = playerRef.current;
    autoplayBlockedRef.current = false;
    errorMessageRef.current = '';
    setAutoplayBlocked(false);
    setErrorMessage('');
    if (!player || !isApiReady) return;
    try {
      if (stateRef.current.isMuted) {
        player.mute();
      } else {
        player.unMute();
      }
      player.setVolume(stateRef.current.volume);
      player.playVideo();
      emitProgressSnapshot(player, { autoplayBlocked: false, errorMessage: '' });
    } catch {
      // Ignora erro transitório da API
    }
  }, [isApiReady, emitProgressSnapshot]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    const currentlyActive = attachPlayer
      ? isPlaying || (isBuffering && wantPlayRef.current)
      : Boolean(stateRef.current.wantAutoPlay);
    const nextPlay = autoplayBlocked ? true : !currentlyActive;
    wantPlayRef.current = nextPlay;
    autoplayBlockedRef.current = false;
    errorMessageRef.current = '';
    setAutoplayBlocked(false);
    setErrorMessage('');
    persistState({
      wantAutoPlay: nextPlay,
      ...(nextPlay && stateRef.current.isMuted ? { isMuted: false } : {}),
    });

    if (!nextPlay) {
      setPlaybackProgress((prev) => ({ ...prev, isPlaying: false }));
    }

    if (!player || !isApiReady) return;

    try {
      if (nextPlay) {
        if (stateRef.current.isMuted) {
          player.unMute();
        }
        player.setVolume(stateRef.current.volume);
        player.playVideo();
      } else {
        setIsBuffering(false);
        player.pauseVideo();
      }
    } catch {
      // Ignora erro transitório de API
    }
  }, [attachPlayer, autoplayBlocked, isApiReady, isBuffering, isPlaying, persistState]);

  const toggleShuffle = useCallback(() => {
    const nextShuffled = !stateRef.current.isShuffled;
    persistState({ isShuffled: nextShuffled });

    const player = playerRef.current;
    if (player && isApiReady && typeof player.setShuffle === 'function') {
      try {
        player.setShuffle(nextShuffled);
      } catch {
        // Ignora
      }
    }
  }, [isApiReady, persistState]);

  const selectTrack = useCallback(
    (trackId) => {
      const target = stateRef.current.tracks.find((t) => t.id === trackId);
      if (!target) return;

      consecutiveFailuresRef.current = 0;
      lastTrackSyncAtRef.current = Date.now();
      playedHistoryRef.current.add(trackId);
      wantPlayRef.current = true;
      setAutoplayBlocked(false);
      setErrorMessage('');
      persistState({ activeTrackId: trackId, ytPlaylistIndex: 0, wantAutoPlay: true, isMuted: false });

      const player = playerRef.current;
      if (player && isApiReady) {
        try {
          player.unMute();
          player.setVolume(stateRef.current.volume);
        } catch {
          // Ignora
        }
        loadTrackIntoPlayer(player, target, true, 0);
      }
    },
    [isApiReady, loadTrackIntoPlayer, persistState]
  );

  const playRandomNow = useCallback(() => {
    const { tracks, activeTrackId } = stateRef.current;
    if (tracks.length === 0) return;
    if (!stateRef.current.isShuffled) {
      persistState({ isShuffled: true });
    }
    const chosen = pickNextTrack(tracks, activeTrackId, true);
    selectTrack(chosen.id);
  }, [persistState, pickNextTrack, selectTrack]);

  const prevTrack = useCallback(() => {
    const { tracks, activeTrackId } = stateRef.current;
    if (tracks.length === 0) return;

    const player = playerRef.current;
    const current = tracks.find((t) => t.id === activeTrackId) || tracks[0];
    if (current.kind === 'playlist' && player && isApiReady && typeof player.getPlaylistIndex === 'function') {
      const ytIdx = player.getPlaylistIndex?.() ?? 0;
      if (ytIdx > 0) {
        const shouldPlay = wantPlayRef.current || isPlaying;
        const prevYtIdx = ytIdx - 1;
        lastTrackSyncAtRef.current = Date.now();
        wantPlayRef.current = shouldPlay;
        loadedKeyRef.current = `${current.kind}:${current.ytId}:${prevYtIdx}`;
        persistState({ ytPlaylistIndex: prevYtIdx, wantAutoPlay: shouldPlay });
        player.previousVideo();
        return;
      }
    }

    const idx = tracks.findIndex((t) => t.id === activeTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    const prevItem = tracks[prevIdx];
    const shouldPlay = wantPlayRef.current || isPlaying;

    lastTrackSyncAtRef.current = Date.now();
    wantPlayRef.current = shouldPlay;
    persistState({ activeTrackId: prevItem.id, ytPlaylistIndex: 0, wantAutoPlay: shouldPlay });
    if (playerRef.current && isApiReady) {
      loadTrackIntoPlayer(playerRef.current, prevItem, shouldPlay, 0);
    }
  }, [isApiReady, isPlaying, loadTrackIntoPlayer, persistState]);

  const setVolume = useCallback(
    (rawVol) => {
      const vol = Math.min(100, Math.max(0, Math.round(Number(rawVol) || 0)));
      const muted = vol === 0;
      persistState({ volume: vol, isMuted: muted });
      const player = playerRef.current;
      if (player && isApiReady) {
        try {
          player.setVolume(vol);
          if (muted) {
            player.mute();
          } else {
            player.unMute();
          }
        } catch {
          // Ignora
        }
      }
    },
    [isApiReady, persistState]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !savedState.isMuted;
    const restoredVol = !nextMuted && savedState.volume === 0 ? 50 : savedState.volume;
    persistState({ isMuted: nextMuted, volume: restoredVol });

    const player = playerRef.current;
    if (player && isApiReady) {
      try {
        if (nextMuted) {
          player.mute();
        } else {
          player.setVolume(restoredVol);
          player.unMute();
        }
      } catch {
        // Ignora
      }
    }
  }, [isApiReady, persistState, savedState.isMuted, savedState.volume]);

  const addYouTubeLink = useCallback(
    async (rawUrl, customTitle = '', autoPlay = true) => {
      const parsed = parseYouTubeInput(rawUrl);
      if (!parsed) {
        return {
          ok: false,
          error: 'Link inválido. Cole um URL do YouTube (vídeo ou playlist).',
        };
      }

      const existing = stateRef.current.tracks.find(
        (t) => t.ytId === parsed.ytId && t.kind === parsed.kind
      );
      if (existing) {
        if (autoPlay) selectTrack(existing.id);
        return { ok: true, track: existing };
      }

      setAddingTrack(true);
      try {
        const fetchedTitle =
          customTitle.trim() ||
          (await fetchYouTubeTitle(
            parsed.url,
            parsed.kind === 'playlist' ? 'Playlist do YouTube' : 'Música do YouTube'
          ));

        const newTrack = {
          id: `yt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: parsed.kind,
          ytId: parsed.ytId,
          tags: fetchedTitle.toLowerCase(),
          title: fetchedTitle,
          url: parsed.url,
        };

        consecutiveFailuresRef.current = 0;
        lastTrackSyncAtRef.current = Date.now();
        playedHistoryRef.current.add(newTrack.id);

        if (autoPlay) {
          wantPlayRef.current = true;
          setAutoplayBlocked(false);
          setErrorMessage('');
        }

        persistState((prev) => ({
          ...prev,
          tracks: [newTrack, ...prev.tracks],
          ...(autoPlay ? { activeTrackId: newTrack.id, ytPlaylistIndex: 0, wantAutoPlay: true, isMuted: false } : {}),
        }));

        if (autoPlay && playerRef.current && isApiReady) {
          try {
            playerRef.current.unMute();
            playerRef.current.setVolume(stateRef.current.volume);
          } catch {
            // Ignora
          }
          loadTrackIntoPlayer(playerRef.current, newTrack, true, 0);
        }

        return { ok: true, track: newTrack };
      } finally {
        setAddingTrack(false);
      }
    },
    [isApiReady, loadTrackIntoPlayer, persistState, selectTrack]
  );

  const updateApiKey = useCallback((newKey) => {
    const cleaned = String(newKey || '').trim();
    saveYouTubeApiKey(cleaned);
    setApiKey(cleaned);
    setSearchError('');
  }, []);

  const performYouTubeSearch = useCallback(
    async (rawQuery) => {
      const q = String(rawQuery || '').trim();
      if (!q) {
        setSearchResults([]);
        setSearchError('');
        return;
      }

      if (!apiKey) {
        setSearchResults([]);
        setSearchError('NO_API_KEY');
        return;
      }

      setIsSearching(true);
      setSearchError('');
      try {
        const results = await searchYouTubeCatalog(q, apiKey);
        setSearchResults(results);
        if (results.length === 0) {
          setSearchError('Nenhuma música incorporável encontrada no YouTube para esta pesquisa.');
        }
      } catch (err) {
        setSearchResults([]);
        setSearchError(err?.message || 'Erro ao pesquisar no YouTube.');
      } finally {
        setIsSearching(false);
      }
    },
    [apiKey]
  );

  const clearSearch = useCallback(() => {
    setSearchResults([]);
    setSearchError('');
  }, []);

  const removeTrack = useCallback(
    (trackId) => {
      const currentTracks = stateRef.current.tracks;
      if (currentTracks.length <= 1) return;

      const filtered = currentTracks.filter((t) => t.id !== trackId);
      const removedActive = stateRef.current.activeTrackId === trackId;
      const nextActive = removedActive
        ? filtered[0]
        : filtered.find((t) => t.id === stateRef.current.activeTrackId) || filtered[0];

      persistState({
        tracks: filtered,
        activeTrackId: nextActive.id,
        ...(removedActive ? { ytPlaylistIndex: 0 } : {}),
      });

      if (removedActive && playerRef.current && isApiReady) {
        loadTrackIntoPlayer(playerRef.current, nextActive, wantPlayRef.current, 0);
      }
    },
    [isApiReady, loadTrackIntoPlayer, persistState]
  );

  const resetDefaultTracks = useCallback(() => {
    const first = DEFAULT_YOUTUBE_TRACKS[0];
    consecutiveFailuresRef.current = 0;
    lastTrackSyncAtRef.current = Date.now();
    playedHistoryRef.current = new Set([first.id]);
    setErrorMessage('');
    persistState({
      tracks: DEFAULT_YOUTUBE_TRACKS,
      activeTrackId: first.id,
      ytPlaylistIndex: 0,
    });
    if (playerRef.current && isApiReady) {
      loadTrackIntoPlayer(playerRef.current, first, wantPlayRef.current, 0);
    }
  }, [isApiReady, loadTrackIntoPlayer, persistState]);

  const applyRemotePlaylist = useCallback(
    (remotePlaylist) => {
      if (!remotePlaylist || !Array.isArray(remotePlaylist.tracks) || remotePlaylist.tracks.length === 0) {
        return;
      }

      const prev = stateRef.current;
      const prevActive =
        prev.tracks.find((t) => t.id === prev.activeTrackId) || prev.tracks[0];

      const safeTracks = remotePlaylist.tracks.filter((t) => t && t.ytId && t.kind);
      if (safeTracks.length === 0) return;

      const hasActive = safeTracks.some((t) => t.id === remotePlaylist.activeTrackId);
      const nextActiveId = hasActive ? remotePlaylist.activeTrackId : safeTracks[0].id;
      const nextActive = safeTracks.find((t) => t.id === nextActiveId) || safeTracks[0];
      const nextPlaylistIndex = Math.max(0, Math.floor(Number(remotePlaylist.ytPlaylistIndex) || 0));
      const nextShuffled = remotePlaylist.isShuffled !== false;
      const nextAutoPlay = Boolean(remotePlaylist.wantAutoPlay);
      const rawRemoteVol = Number(remotePlaylist.volume);
      const nextVolume = Number.isFinite(rawRemoteVol)
        ? Math.min(100, Math.max(0, Math.round(rawRemoteVol)))
        : prev.volume;
      const nextMuted =
        typeof remotePlaylist.isMuted === 'boolean' ? remotePlaylist.isMuted : prev.isMuted;

      const nextState = {
        ...prev,
        tracks: safeTracks,
        activeTrackId: nextActive.id,
        ytPlaylistIndex: nextPlaylistIndex,
        isShuffled: nextShuffled,
        wantAutoPlay: nextAutoPlay,
        volume: nextVolume,
        isMuted: nextMuted,
      };

      const trackChanged =
        !prevActive ||
        prevActive.id !== nextActive.id ||
        prevActive.ytId !== nextActive.ytId ||
        prevActive.kind !== nextActive.kind;
      const playlistIndexChanged =
        !trackChanged &&
        nextActive.kind === 'playlist' &&
        nextPlaylistIndex !== Math.max(0, Math.floor(Number(prev.ytPlaylistIndex) || 0));
      const playStateChanged = nextAutoPlay !== prev.wantAutoPlay;
      const shuffleChanged = nextShuffled !== prev.isShuffled;

      remoteApplyAtRef.current = Date.now();
      if (trackChanged || playlistIndexChanged) {
        lastTrackSyncAtRef.current = Date.now();
        playedHistoryRef.current.add(nextActive.id);
      }

      wantPlayRef.current = nextAutoPlay;
      persistState(nextState, { sync: false });

      const player = playerRef.current;
      if (!player || !isApiReady) return;

      try {
        player.setVolume(nextVolume);
        if (nextMuted) {
          player.mute();
        } else {
          player.unMute();
        }

        if (trackChanged) {
          setAutoplayBlocked(false);
          loadTrackIntoPlayer(player, nextActive, nextAutoPlay, nextPlaylistIndex);
          if (nextAutoPlay) {
            scheduleAutoplayCheck(player);
          } else {
            setIsBuffering(false);
          }
        } else if (playlistIndexChanged) {
          loadedKeyRef.current = `${nextActive.kind}:${nextActive.ytId}:${nextPlaylistIndex}`;
          if (nextAutoPlay && typeof player.playVideoAt === 'function') {
            setAutoplayBlocked(false);
            player.playVideoAt(nextPlaylistIndex);
            scheduleAutoplayCheck(player);
          } else {
            loadTrackIntoPlayer(player, nextActive, nextAutoPlay, nextPlaylistIndex);
          }
        } else if (playStateChanged) {
          if (nextAutoPlay) {
            setAutoplayBlocked(false);
            player.playVideo();
            scheduleAutoplayCheck(player);
          } else {
            setIsBuffering(false);
            player.pauseVideo();
          }
        } else if (shuffleChanged && nextActive.kind === 'playlist' && typeof player.setShuffle === 'function') {
          player.setShuffle(nextShuffled);
        }
      } catch {
        // Ignora erro transitório da IFrame API
      }
    },
    [isApiReady, loadTrackIntoPlayer, persistState, scheduleAutoplayCheck]
  );

  const seekTo = useCallback(
    (rawSeconds) => {
      const targetSec = Math.max(0, Number(rawSeconds) || 0);
      setPlaybackProgress((prev) => ({
        ...prev,
        currentTime: prev.duration > 0 ? Math.min(targetSec, prev.duration) : targetSec,
        updatedAt: Date.now(),
      }));

      if (attachPlayer) {
        const player = playerRef.current;
        if (player && isApiReady && typeof player.seekTo === 'function') {
          try {
            player.seekTo(targetSec, true);
            emitProgressSnapshot(player);
          } catch {
            // Ignora erro transitório
          }
        }
      } else {
        onSyncCommandRef.current?.({ type: 'seek', seconds: targetSec });
      }
    },
    [attachPlayer, isApiReady, emitProgressSnapshot]
  );

  const applyRemoteProgress = useCallback((remoteProgress) => {
    if (!remoteProgress || typeof remoteProgress !== 'object') return;
    if (remoteProgress.title) {
      setLiveTrackTitle(remoteProgress.title);
    }
    setPlaybackProgress({
      trackId: String(remoteProgress.trackId || ''),
      title: String(remoteProgress.title || ''),
      currentTime: Math.max(0, Number(remoteProgress.currentTime) || 0),
      duration: Math.max(0, Number(remoteProgress.duration) || 0),
      isPlaying: Boolean(remoteProgress.isPlaying),
      isLive: Boolean(remoteProgress.isLive),
      autoplayBlocked: Boolean(remoteProgress.autoplayBlocked),
      errorMessage: String(remoteProgress.errorMessage || ''),
      updatedAt: Number(remoteProgress.updatedAt) || Date.now(),
    });
  }, []);

  const applyRemoteCommand = useCallback(
    (command) => {
      if (!attachPlayer || !command || typeof command !== 'object') return;
      if (command.type === 'seek') {
        const targetSec = Math.max(0, Number(command.seconds) || 0);
        const player = playerRef.current;
        if (player && isApiReady && typeof player.seekTo === 'function') {
          try {
            player.seekTo(targetSec, true);
            emitProgressSnapshot(player);
          } catch {
            // Ignora erro transitório
          }
        }
      }
    },
    [attachPlayer, isApiReady, emitProgressSnapshot]
  );

  const displayTitle = liveTrackTitle || activeTrack?.title || 'Música Ambiente';

  return {
    playerHostRef,
    tracks: savedState.tracks,
    activeTrack,
    ytPlaylistIndex: savedState.ytPlaylistIndex,
    wantAutoPlay: savedState.wantAutoPlay,
    displayTitle,
    isApiReady,
    isPlaying,
    isBuffering,
    isShuffled: savedState.isShuffled,
    autoplayBlocked,
    volume: savedState.volume,
    isMuted: savedState.isMuted,
    playbackProgress,
    errorMessage,
    addingTrack,
    apiKey,
    hasEnvApiKey,
    searchResults,
    isSearching,
    searchError,
    togglePlay,
    unblockLocalAudio,
    toggleShuffle,
    playRandomNow,
    selectTrack,
    nextTrack,
    prevTrack,
    setVolume,
    toggleMute,
    seekTo,
    addYouTubeLink,
    removeTrack,
    resetDefaultTracks,
    updateApiKey,
    performYouTubeSearch,
    clearSearch,
    applyRemotePlaylist,
    applyRemoteProgress,
    applyRemoteCommand,
  };
}
