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

export default function useYouTubeMusic() {
  const [savedState, setSavedState] = useState(loadSavedMusicState);
  const [isApiReady, setIsApiReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [liveTrackTitle, setLiveTrackTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [addingTrack, setAddingTrack] = useState(false);

  const [apiKey, setApiKey] = useState(getSavedYouTubeApiKey);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const hasEnvApiKey = Boolean(String(import.meta.env?.VITE_YOUTUBE_API_KEY || '').trim());

  const playerHostRef = useRef(null);
  const playerRef = useRef(null);
  const stateRef = useRef(savedState);
  const wantPlayRef = useRef(savedState.wantAutoPlay);
  const consecutiveFailuresRef = useRef(0);
  const playedHistoryRef = useRef(new Set([savedState.activeTrackId]));
  const autoplayCheckTimerRef = useRef(null);

  stateRef.current = savedState;

  const activeTrack =
    savedState.tracks.find((t) => t.id === savedState.activeTrackId) || savedState.tracks[0];

  const persistState = useCallback((updater) => {
    setSavedState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      try {
        localStorage.setItem(YOUTUBE_MUSIC_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora erro de persistência local
      }
      return next;
    });
  }, []);

  const loadTrackIntoPlayer = useCallback((player, track, shouldPlay) => {
    if (!player || !track) return;
    setErrorMessage('');
    setLiveTrackTitle('');

    try {
      if (track.kind === 'playlist') {
        const listPayload = {
          listType: 'playlist',
          list: track.ytId,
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
          player.nextVideo();
          return;
        }
      }

      const nextItem = pickNextTrack(tracks, activeTrackId, isShuffled);
      const shouldPlay = typeof forcePlay === 'boolean' ? forcePlay : wantPlayRef.current;

      wantPlayRef.current = shouldPlay;
      persistState({ activeTrackId: nextItem.id, wantAutoPlay: shouldPlay });
      if (player) {
        loadTrackIntoPlayer(player, nextItem, shouldPlay);
      }
    },
    [loadTrackIntoPlayer, persistState, pickNextTrack]
  );

  // Inicializa o motor oficial YouTube IFrame API (permanece montado mesmo com a barra oculta)
  useEffect(() => {
    let cancelled = false;
    let instance = null;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !playerHostRef.current) return;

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
        }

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

                event.target.setVolume(stateRef.current.volume);
                if (stateRef.current.isMuted) {
                  event.target.mute();
                } else {
                  event.target.unMute();
                }

                if (initialTrack.kind === 'playlist' && typeof event.target.setShuffle === 'function') {
                  event.target.setShuffle(stateRef.current.isShuffled);
                }

                if (wantPlayRef.current) {
                  event.target.playVideo();
                  clearTimeout(autoplayCheckTimerRef.current);
                  autoplayCheckTimerRef.current = setTimeout(() => {
                    if (cancelled || !playerRef.current) return;
                    const st = playerRef.current.getPlayerState?.();
                    if (
                      wantPlayRef.current &&
                      st !== YT.PlayerState.PLAYING &&
                      st !== YT.PlayerState.BUFFERING
                    ) {
                      setAutoplayBlocked(true);
                      setIsPlaying(false);
                    }
                  }, 1800);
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
                setIsPlaying(true);
                setIsBuffering(false);
                setAutoplayBlocked(false);
                setErrorMessage('');
                const data = event.target.getVideoData?.();
                if (data?.title) setLiveTrackTitle(data.title);
              } else if (st === YTState.BUFFERING) {
                if (wantPlayRef.current) {
                  setIsBuffering(true);
                }
              } else if (st === YTState.PAUSED) {
                setIsPlaying(false);
                setIsBuffering(false);
              } else if (st === YTState.CUED) {
                setIsBuffering(false);
                const data = event.target.getVideoData?.();
                if (data?.title) setLiveTrackTitle(data.title);
              } else if (st === YTState.ENDED) {
                setIsBuffering(false);
                const currentTracks = stateRef.current.tracks;
                if (currentTracks.length > 1) {
                  nextTrack(true);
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
              setIsBuffering(false);
              setIsPlaying(false);
              setErrorMessage(getYoutubeErrorMessage(event.data));

              const total = stateRef.current.tracks.length;
              consecutiveFailuresRef.current += 1;
              if (total > 1 && consecutiveFailuresRef.current < total && wantPlayRef.current) {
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
  }, [nextTrack]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    const nextPlay = autoplayBlocked ? true : !(isPlaying || (isBuffering && wantPlayRef.current));
    wantPlayRef.current = nextPlay;
    setAutoplayBlocked(false);
    setErrorMessage('');
    persistState({ wantAutoPlay: nextPlay });

    if (!player || !isApiReady) return;

    try {
      if (nextPlay) {
        if (stateRef.current.isMuted) {
          player.unMute();
          persistState({ isMuted: false });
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
  }, [autoplayBlocked, isApiReady, isBuffering, isPlaying, persistState]);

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
      playedHistoryRef.current.add(trackId);
      wantPlayRef.current = true;
      setAutoplayBlocked(false);
      setErrorMessage('');
      persistState({ activeTrackId: trackId, wantAutoPlay: true, isMuted: false });

      const player = playerRef.current;
      if (player && isApiReady) {
        try {
          player.unMute();
          player.setVolume(stateRef.current.volume);
        } catch {
          // Ignora
        }
        loadTrackIntoPlayer(player, target, true);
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

    const idx = tracks.findIndex((t) => t.id === activeTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    const prevItem = tracks[prevIdx];
    const shouldPlay = wantPlayRef.current || isPlaying;

    persistState({ activeTrackId: prevItem.id, wantAutoPlay: shouldPlay });
    if (playerRef.current && isApiReady) {
      loadTrackIntoPlayer(playerRef.current, prevItem, shouldPlay);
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
        playedHistoryRef.current.add(newTrack.id);

        if (autoPlay) {
          wantPlayRef.current = true;
          setAutoplayBlocked(false);
          setErrorMessage('');
        }

        persistState((prev) => ({
          ...prev,
          tracks: [newTrack, ...prev.tracks],
          ...(autoPlay ? { activeTrackId: newTrack.id, wantAutoPlay: true, isMuted: false } : {}),
        }));

        if (autoPlay && playerRef.current && isApiReady) {
          try {
            playerRef.current.unMute();
            playerRef.current.setVolume(stateRef.current.volume);
          } catch {
            // Ignora
          }
          loadTrackIntoPlayer(playerRef.current, newTrack, true);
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
      });

      if (removedActive && playerRef.current && isApiReady) {
        loadTrackIntoPlayer(playerRef.current, nextActive, wantPlayRef.current);
      }
    },
    [isApiReady, loadTrackIntoPlayer, persistState]
  );

  const resetDefaultTracks = useCallback(() => {
    const first = DEFAULT_YOUTUBE_TRACKS[0];
    consecutiveFailuresRef.current = 0;
    playedHistoryRef.current = new Set([first.id]);
    setErrorMessage('');
    persistState({
      tracks: DEFAULT_YOUTUBE_TRACKS,
      activeTrackId: first.id,
    });
    if (playerRef.current && isApiReady) {
      loadTrackIntoPlayer(playerRef.current, first, wantPlayRef.current);
    }
  }, [isApiReady, loadTrackIntoPlayer, persistState]);

  const displayTitle = liveTrackTitle || activeTrack?.title || 'Música Ambiente';

  return {
    playerHostRef,
    tracks: savedState.tracks,
    activeTrack,
    displayTitle,
    isApiReady,
    isPlaying,
    isBuffering,
    isShuffled: savedState.isShuffled,
    autoplayBlocked,
    volume: savedState.volume,
    isMuted: savedState.isMuted,
    errorMessage,
    addingTrack,
    apiKey,
    hasEnvApiKey,
    searchResults,
    isSearching,
    searchError,
    togglePlay,
    toggleShuffle,
    playRandomNow,
    selectTrack,
    nextTrack,
    prevTrack,
    setVolume,
    toggleMute,
    addYouTubeLink,
    removeTrack,
    resetDefaultTracks,
    updateApiKey,
    performYouTubeSearch,
    clearSearch,
  };
}
