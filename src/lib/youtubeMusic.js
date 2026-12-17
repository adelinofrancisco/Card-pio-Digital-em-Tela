export const YOUTUBE_MUSIC_STORAGE_KEY = '4ef_tv_youtube_music_v2';
export const YOUTUBE_API_KEY_STORAGE_KEY = '4ef_tv_youtube_api_key_v1';

/**
 * Estações ambiente verificadas e prontas a tocar (incorporação verificada sem bloqueios).
 * O utilizador pode adicionar vídeos/playlists do YouTube ou ligar pesquisa ao vivo via chave API v3.
 */
export const DEFAULT_YOUTUBE_TRACKS = [
  {
    id: 'yt-jazz-24h',
    kind: 'video',
    ytId: 'zPbD2vcl2R0',
    title: 'Relaxing Jazz & Coffee Shop 24/7',
    tags: 'jazz restaurante lounge suave instrumental café',
    url: 'https://www.youtube.com/watch?v=zPbD2vcl2R0',
  },
  {
    id: 'yt-bossa-cafe',
    kind: 'video',
    ytId: 'mTdvM-8Dw2I',
    title: 'Bossa Nova & Jazz Café Instrumental',
    tags: 'bossa nova brasil jazz almoço jantar relaxante',
    url: 'https://www.youtube.com/watch?v=mTdvM-8Dw2I',
  },
  {
    id: 'yt-smooth-bossa',
    kind: 'video',
    ytId: 'N5dJIr3-QdI',
    title: 'Lounge Café & Bossa Suave',
    tags: 'bossa lounge cafe ambiente jantar tranquilo',
    url: 'https://www.youtube.com/watch?v=N5dJIr3-QdI',
  },
  {
    id: 'yt-brazil-bossa',
    kind: 'video',
    ytId: 'xXcUw_5ucO0',
    title: 'Bossa Nova Brasileira & Violão',
    tags: 'brasil violao bossa nova acustico restaurante',
    url: 'https://www.youtube.com/watch?v=xXcUw_5ucO0',
  },
  {
    id: 'yt-christmas-jazz',
    kind: 'video',
    ytId: 't8C_sEWYKyg',
    title: 'Natal Acústico & Jazz Festivo',
    tags: 'natal boas festas christmas jazz lareira',
    url: 'https://www.youtube.com/watch?v=t8C_sEWYKyg',
  },
];

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[A-Za-z0-9_-]{10,}$/;

/**
 * Extrai ID de vídeo e/ou playlist a partir de qualquer link ou ID do YouTube.
 */
export function parseYouTubeInput(rawInput) {
  const input = String(rawInput || '').trim();
  if (!input) return null;

  if (YOUTUBE_ID_REGEX.test(input)) {
    return {
      kind: 'video',
      ytId: input,
      startVideoId: null,
      url: `https://www.youtube.com/watch?v=${input}`,
    };
  }

  if (PLAYLIST_ID_REGEX.test(input) && /^(PL|UU|OL|FL)/i.test(input)) {
    return {
      kind: 'playlist',
      ytId: input,
      startVideoId: null,
      url: `https://www.youtube.com/playlist?list=${input}`,
    };
  }

  let parsedUrl;
  try {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    parsedUrl = new URL(normalized);
  } catch {
    return null;
  }

  const host = parsedUrl.hostname.replace(/^www\./i, '').toLowerCase();
  const isYouTubeDomain =
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com';

  if (!isYouTubeDomain) return null;

  let videoId = null;
  const listId = parsedUrl.searchParams.get('list');

  if (host === 'youtu.be') {
    const seg = parsedUrl.pathname.split('/').filter(Boolean)[0];
    if (seg && YOUTUBE_ID_REGEX.test(seg)) videoId = seg;
  } else {
    const vParam = parsedUrl.searchParams.get('v');
    if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
      videoId = vParam;
    } else {
      const parts = parsedUrl.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        ['embed', 'live', 'shorts', 'v'].includes(parts[0]) &&
        YOUTUBE_ID_REGEX.test(parts[1])
      ) {
        videoId = parts[1];
      }
    }
  }

  const isUsablePlaylist =
    listId && PLAYLIST_ID_REGEX.test(listId) && !/^RD/i.test(listId);

  if (isUsablePlaylist && (!videoId || parsedUrl.pathname.includes('playlist'))) {
    return {
      kind: 'playlist',
      ytId: listId,
      startVideoId: videoId || null,
      url: `https://www.youtube.com/playlist?list=${listId}`,
    };
  }

  if (videoId && isUsablePlaylist) {
    return {
      kind: 'playlist',
      ytId: listId,
      startVideoId: videoId,
      url: `https://www.youtube.com/watch?v=${videoId}&list=${listId}`,
    };
  }

  if (videoId) {
    return {
      kind: 'video',
      ytId: videoId,
      startVideoId: null,
      url: `https://www.youtube.com/watch?v=${videoId}`,
    };
  }

  return null;
}

export function getSavedYouTubeApiKey() {
  const envKey = String(import.meta.env?.VITE_YOUTUBE_API_KEY || '').trim();
  if (envKey) return envKey;
  try {
    return String(localStorage.getItem(YOUTUBE_API_KEY_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveYouTubeApiKey(key) {
  try {
    const trimmed = String(key || '').trim();
    if (trimmed) {
      localStorage.setItem(YOUTUBE_API_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(YOUTUBE_API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignora erro de localStorage
  }
}

function decodeHtmlEntities(text) {
  return String(text || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

/**
 * Pesquisa músicas e playlists diretamente no YouTube Data API v3 quando uma chave estiver ativa.
 * Filtra apenas vídeos com incorporação permitida (`videoEmbeddable=true`) para funcionar na Smart TV.
 */
export async function searchYouTubeCatalog(query, apiKey, maxResults = 8) {
  const q = String(query || '').trim();
  const key = String(apiKey || '').trim();
  if (!q) return [];
  if (!key) {
    throw new Error('NO_API_KEY');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const endpoint =
      `https://www.googleapis.com/youtube/v3/search` +
      `?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=${maxResults}` +
      `&q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}`;

    const res = await fetch(endpoint, { signal: controller.signal });
    const data = await res.json();

    if (!res.ok) {
      const apiMsg = data?.error?.message || 'Erro ao pesquisar no YouTube.';
      throw new Error(apiMsg);
    }

    return (data.items || [])
      .filter((item) => item?.id?.videoId)
      .map((item) => ({
        kind: 'video',
        ytId: item.id.videoId,
        title: decodeHtmlEntities(item.snippet?.title) || 'Música do YouTube',
        channel: decodeHtmlEntities(item.snippet?.channelTitle) || 'YouTube',
        thumbnail: item.snippet?.thumbnails?.default?.url || '',
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      }));
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Tenta obter o título oficial via oEmbed do YouTube (com timeout curto e fallback seguro).
 */
export async function fetchYouTubeTitle(url, fallbackTitle = 'Música do YouTube') {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
      { signal: controller.signal }
    );
    if (!res.ok) return fallbackTitle;
    const data = await res.json();
    return data?.title ? String(data.title).trim() : fallbackTitle;
  } catch {
    return fallbackTitle;
  } finally {
    clearTimeout(timeout);
  }
}

let youtubeApiPromise = null;

/**
 * Carrega a API oficial do IFrame Player do YouTube exatamente uma vez.
 */
export function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Ambiente sem browser'));
  }

  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }

  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    const timeout = setTimeout(() => {
      reject(new Error('Tempo limite ao carregar o leitor do YouTube.'));
    }, 15000);

    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      if (typeof prevCallback === 'function') {
        try {
          prevCallback();
        } catch {
          // Ignora callback anterior
        }
      }
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        clearTimeout(timeout);
        youtubeApiPromise = null;
        reject(new Error('Não foi possível ligar ao YouTube.'));
      };
      document.head.appendChild(script);
    }
  });

  return youtubeApiPromise;
}
