import { isSupabaseConfigured, supabase } from './supabaseClient';
import { normalizeAnnouncements, normalizeCustomColors, normalizeFestiveText } from './tvThemes';
import { YOUTUBE_MUSIC_STORAGE_KEY } from './youtubeMusic';

function getSyncRoomSuffix() {
  if (typeof window === 'undefined') return '';
  try {
    const raw = new URLSearchParams(window.location.search).get('sala') || '';
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    return cleaned ? `__${cleaned}` : '';
  } catch {
    return '';
  }
}

const SYNC_ROOM_SUFFIX = getSyncRoomSuffix();

export const TV_SETTINGS_STORAGE_KEY = `4ef_tv_settings_v3${SYNC_ROOM_SUFFIX}`;
export const TV_SCENE_STORAGE_KEY = `4ef_tv_scene_v1${SYNC_ROOM_SUFFIX}`;
const SETTINGS_SYNC_META_KEY = `4ef_tv_settings_sync_meta_v1${SYNC_ROOM_SUFFIX}`;
const SCENE_SYNC_META_KEY = `4ef_tv_scene_sync_meta_v1${SYNC_ROOM_SUFFIX}`;
const MUSIC_SYNC_META_KEY = `4ef_tv_music_sync_meta_v1${SYNC_ROOM_SUFFIX}`;

const SUPABASE_BROADCAST_CHANNEL = `4ef_tv_broadcast_sync_v1${SYNC_ROOM_SUFFIX}`;
const SUPABASE_DB_CHANNEL = `4ef_tv_db_sync_v1${SYNC_ROOM_SUFFIX}`;
const TV_SYNC_TABLE = 'tv_sync_state';
const TV_SYNC_ROW_ID = SYNC_ROOM_SUFFIX ? `room${SYNC_ROOM_SUFFIX}` : 'default';
const LOCAL_BROADCAST_NAME = `4ef_tv_screen_sync_v1${SYNC_ROOM_SUFFIX}`;

const SCREEN_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `tv-${crypto.randomUUID().slice(0, 8)}`
    : `tv-${Math.random().toString(36).slice(2, 10)}`;

const SCREEN_JOINED_AT = Date.now();

export function getScreenInstanceId() {
  return SCREEN_ID;
}

function toNonNegInt(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
}

export function pickSyncSettings(settings) {
  if (!settings || typeof settings !== 'object') return null;
  return {
    layout: settings.layout,
    themeId: settings.themeId,
    intervalSeconds: settings.intervalSeconds,
    gridIntervalSeconds: settings.gridIntervalSeconds ?? 6,
    showProgressBar: settings.showProgressBar !== false,
    progressBarSpeed: settings.progressBarSpeed ?? 1,
    progressBarEasing: settings.progressBarEasing || 'linear',
    enabledCategories: Array.isArray(settings.enabledCategories)
      ? settings.enabledCategories
      : [],
    showQrBadge: Boolean(settings.showQrBadge),
    autoDimControls: Boolean(settings.autoDimControls),
    autoColorChange: Boolean(settings.autoColorChange),
    lockedColorCategory: settings.lockedColorCategory ?? null,
    customColors: normalizeCustomColors(settings.customColors),
    fontSize: typeof settings.fontSize === 'string' ? settings.fontSize : 'normal',
    hideHeader: Boolean(settings.hideHeader),
    showFestiveSlide: settings.showFestiveSlide !== false,
    activeAnnouncementId:
      typeof settings.activeAnnouncementId === 'string' && settings.activeAnnouncementId.trim()
        ? settings.activeAnnouncementId.trim()
        : 'natal',
    announcements: normalizeAnnouncements(settings.announcements),
    festiveText: normalizeFestiveText(settings.festiveText),
  };
}

export function pickSyncScene(scene) {
  if (!scene || typeof scene !== 'object') return null;
  return {
    slideIndex: toNonNegInt(scene.slideIndex, 0),
    activeItemIndex: toNonNegInt(scene.activeItemIndex, 0),
    cinemaFlatIndex: toNonNegInt(scene.cinemaFlatIndex, 0),
    gridSlideIndex: toNonNegInt(scene.gridSlideIndex, 0),
    isPlaying: scene.isPlaying !== false,
    manualTick: toNonNegInt(scene.manualTick, 0),
  };
}

export function pickSyncPlaylist(musicState) {
  if (!musicState || typeof musicState !== 'object') return null;
  const tracks = Array.isArray(musicState.tracks)
    ? musicState.tracks
        .filter((t) => t && t.ytId && t.kind)
        .map((t) => ({
          id: String(t.id),
          kind: t.kind,
          ytId: String(t.ytId),
          title: String(t.title || 'Música do YouTube'),
          tags: String(t.tags || ''),
          url: String(t.url || ''),
        }))
    : [];

  if (tracks.length === 0) return null;

  const hasActive = tracks.some((t) => t.id === musicState.activeTrackId);
  const rawVolume = Number(musicState.volume);
  const safeVolume = Number.isFinite(rawVolume)
    ? Math.min(100, Math.max(0, Math.round(rawVolume)))
    : 55;
  return {
    tracks,
    activeTrackId: hasActive ? musicState.activeTrackId : tracks[0].id,
    ytPlaylistIndex: toNonNegInt(musicState.ytPlaylistIndex, 0),
    isShuffled: musicState.isShuffled !== false,
    wantAutoPlay: Boolean(musicState.wantAutoPlay),
    volume: safeVolume,
    isMuted: Boolean(musicState.isMuted),
  };
}

function readMetaTimestamp(storage, key) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return typeof parsed?.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
      ? parsed.updatedAt
      : 0;
  } catch {
    return 0;
  }
}

function writeMetaTimestamp(storage, key, updatedAt) {
  try {
    storage?.setItem(key, JSON.stringify({ updatedAt }));
  } catch {
    // Ignora erro de storage
  }
}

function getLocalStorage() {
  return typeof window !== 'undefined' ? window.localStorage : null;
}

function getSessionStorage() {
  return typeof window !== 'undefined' ? window.sessionStorage : null;
}

function persistSceneLocally(scene, updatedAt) {
  const ss = getSessionStorage();
  if (!ss) return;
  try {
    ss.setItem(TV_SCENE_STORAGE_KEY, JSON.stringify(scene));
    writeMetaTimestamp(ss, SCENE_SYNC_META_KEY, updatedAt);
  } catch {
    // Ignora erro de sessionStorage
  }
}

function persistMergedMusicLocally(playlist) {
  try {
    const raw = localStorage.getItem(YOUTUBE_MUSIC_STORAGE_KEY);
    const current = raw ? JSON.parse(raw) : {};
    const merged = {
      ...current,
      tracks: playlist.tracks,
      activeTrackId: playlist.activeTrackId,
      ytPlaylistIndex: toNonNegInt(playlist.ytPlaylistIndex, 0),
      isShuffled: playlist.isShuffled,
      wantAutoPlay: playlist.wantAutoPlay,
      ...(typeof playlist.volume === 'number' ? { volume: playlist.volume } : {}),
      ...(typeof playlist.isMuted === 'boolean' ? { isMuted: playlist.isMuted } : {}),
    };
    localStorage.setItem(YOUTUBE_MUSIC_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignora
  }
}

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

function isMissingSceneColumnError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    (code === 'PGRST204' || code === '42703' || msg.includes('column')) &&
    msg.includes('scene')
  );
}

let settingsTimestamp = readMetaTimestamp(getLocalStorage(), SETTINGS_SYNC_META_KEY);
let sceneTimestamp = readMetaTimestamp(getSessionStorage(), SCENE_SYNC_META_KEY);
let playlistTimestamp = readMetaTimestamp(getLocalStorage(), MUSIC_SYNC_META_KEY);

let broadcastChannel = null;
let supabaseBroadcastChannel = null;
let supabaseBroadcastJoined = false;
let supabasePresenceReady = false;
let hasPendingBroadcast = false;
let hasReceivedRemoteState = false;
let requestRetryTimer = null;
let localHeartbeatTimer = null;
let supabaseDbChannel = null;
let dbTableState = isSupabaseConfigured && supabase ? 'unknown' : 'disabled'; // 'unknown' | 'ready' | 'missing' | 'disabled'
let dbSupportsScene = true;
let dbWriteTimer = null;
let pendingDbPayload = {};
let localEditing = false;
let unloadBound = false;
let visibilityBound = false;
let debugTelemetry = {
  screenId: SCREEN_ID,
  room: SYNC_ROOM_SUFFIX || 'default',
  status: 'local',
  presenceReady: false,
  presenceKeys: [],
  sentCount: 0,
  lastSendStatus: null,
  lastSendAt: 0,
  recvCount: 0,
  lastRecvAt: 0,
  lastRecvFrom: null,
  reqRecvCount: 0,
};

const localPeers = new Map(); // screenId -> { joinedAt, editing, eligibleLeader, seenAt }
const subscribers = new Set(); // { sub..., passive?: boolean }
let leaderState = { isLeader: true, peerCount: 1, anyEditing: false };

function hasActiveLeaderEligibility() {
  for (const sub of subscribers) {
    if (!sub.passive) return true;
  }
  return false;
}

function notifyStatus(status) {
  subscribers.forEach((sub) => {
    sub.onStatusChange?.(status);
  });
}

function notifyLeaderState(next) {
  if (
    next.isLeader === leaderState.isLeader &&
    next.peerCount === leaderState.peerCount &&
    next.anyEditing === leaderState.anyEditing
  ) {
    return;
  }
  leaderState = next;
  subscribers.forEach((sub) => {
    sub.onLeaderChange?.(leaderState);
  });
}

function isPageHidden() {
  return typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false;
}

function recomputeLeaderState() {
  const selfEligible = hasActiveLeaderEligibility();
  const selfHidden = isPageHidden();
  const byScreenId = new Map();

  if (selfEligible) {
    byScreenId.set(SCREEN_ID, {
      screenId: SCREEN_ID,
      joinedAt: SCREEN_JOINED_AT,
      editing: localEditing,
      hidden: selfHidden,
      eligibleLeader: true,
    });
  }

  if (supabasePresenceReady && supabaseBroadcastChannel) {
    try {
      const state = supabaseBroadcastChannel.presenceState() || {};
      const entries = Object.values(state).flat();
      for (const entry of entries) {
        if (!entry || !entry.screenId || entry.eligibleLeader === false) continue;
        const existing = byScreenId.get(entry.screenId);
        const entryJoinedAt = Number(entry.joinedAt) || 0;
        if (!existing || entryJoinedAt < existing.joinedAt) {
          byScreenId.set(entry.screenId, {
            screenId: String(entry.screenId),
            joinedAt: entryJoinedAt,
            editing: Boolean(entry.editing),
            hidden: Boolean(entry.hidden),
            eligibleLeader: true,
          });
        } else if (entry.editing) {
          existing.editing = true;
        }
      }
    } catch {
      // Fallback seguro mantém estado atual
    }
  } else {
    const now = Date.now();
    for (const [peerId, info] of localPeers.entries()) {
      if (now - info.seenAt > 6500) {
        localPeers.delete(peerId);
        continue;
      }
      if (info.eligibleLeader === false) continue;
      byScreenId.set(peerId, {
        screenId: peerId,
        joinedAt: Number(info.joinedAt) || 0,
        editing: Boolean(info.editing),
        hidden: Boolean(info.hidden),
        eligibleLeader: true,
      });
    }
  }

  const candidates = Array.from(byScreenId.values()).sort((a, b) => {
    // Ecrãs visíveis em primeiro plano têm prioridade como líder sobre abas em segundo plano
    if (Boolean(a.hidden) !== Boolean(b.hidden)) return a.hidden ? 1 : -1;
    if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
    return String(a.screenId).localeCompare(String(b.screenId));
  });

  if (candidates.length === 0) {
    notifyLeaderState({ isLeader: selfEligible, peerCount: selfEligible ? 1 : 0, anyEditing: localEditing });
    return;
  }

  const leaderId = candidates[0].screenId;
  notifyLeaderState({
    isLeader: selfEligible && leaderId === SCREEN_ID,
    peerCount: candidates.length,
    anyEditing: candidates.some((c) => Boolean(c.editing)),
  });
}

function syncPresenceTrack() {
  const eligible = hasActiveLeaderEligibility();
  const hidden = isPageHidden();
  if (supabaseBroadcastChannel && supabaseBroadcastJoined) {
    try {
      if (eligible) {
        supabaseBroadcastChannel.track({
          screenId: SCREEN_ID,
          joinedAt: SCREEN_JOINED_AT,
          editing: localEditing,
          hidden,
          eligibleLeader: true,
        });
      } else {
        supabaseBroadcastChannel.untrack();
      }
    } catch {
      // Ignora erro transitório de track
    }
  }

  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({
        event: 'peer_heartbeat',
        payload: {
          screenId: SCREEN_ID,
          joinedAt: SCREEN_JOINED_AT,
          editing: localEditing,
          hidden,
          eligibleLeader: eligible,
        },
      });
    } catch {
      // Ignora
    }
  }

  recomputeLeaderState();
}

function emitBroadcastTransport(event, payload) {
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({ event, payload });
    } catch {
      // Ignora
    }
  }

  if (supabaseBroadcastChannel && supabaseBroadcastJoined) {
    try {
      const sendPromise = supabaseBroadcastChannel.send({
        type: 'broadcast',
        event,
        payload,
      });
      if (event === 'tv_sync') {
        debugTelemetry.sentCount += 1;
        debugTelemetry.lastSendAt = Date.now();
      }
      Promise.resolve(sendPromise)
        .then((res) => {
          if (event === 'tv_sync') debugTelemetry.lastSendStatus = res;
        })
        .catch((err) => {
          if (event === 'tv_sync') debugTelemetry.lastSendStatus = String(err);
        });
    } catch {
      // Ignora
    }
  } else if (event === 'tv_sync' && isSupabaseConfigured && supabase) {
    hasPendingBroadcast = true;
  }
}

function flushDbUpsert() {
  if (dbTableState === 'missing' || dbTableState === 'disabled' || !supabase) {
    pendingDbPayload = {};
    return;
  }

  const body = { ...pendingDbPayload };
  pendingDbPayload = {};
  if (!dbSupportsScene) {
    delete body.scene;
    delete body.scene_updated_at;
  }
  if (Object.keys(body).length === 0) return;

  const runUpsert = (payload) =>
    Promise.resolve(
      supabase.from(TV_SYNC_TABLE).upsert({
        id: TV_SYNC_ROW_ID,
        ...payload,
        updated_by: SCREEN_ID,
        updated_at: new Date().toISOString(),
      })
    );

  runUpsert(body)
    .then(({ error }) => {
      if (!error) return;
      if (isMissingTableError(error)) {
        dbTableState = 'missing';
      } else if (isMissingSceneColumnError(error)) {
        dbSupportsScene = false;
        const withoutScene = { ...body };
        delete withoutScene.scene;
        delete withoutScene.scene_updated_at;
        if (Object.keys(withoutScene).length > 0) {
          runUpsert(withoutScene).catch(() => {});
        }
      }
    })
    .catch(() => {
      // Ignora falha transitória de rede; Realtime Broadcast garante entrega instantânea
    });
}

function queueDbPersist(patch) {
  if (dbTableState === 'missing' || dbTableState === 'disabled' || !supabase) return;
  const filtered = { ...patch };
  // Nunca persiste estado pausado na base de dados para as TVs arrancarem sempre em movimento
  if (filtered.scene && typeof filtered.scene === 'object') {
    filtered.scene = { ...filtered.scene, isPlaying: true };
  }
  if (!dbSupportsScene) {
    delete filtered.scene;
    delete filtered.scene_updated_at;
  }
  if (Object.keys(filtered).length === 0) return;
  pendingDbPayload = { ...pendingDbPayload, ...filtered };
  clearTimeout(dbWriteTimer);
  dbWriteTimer = setTimeout(flushDbUpsert, 180);
}

function applyIncomingPayload(payload) {
  if (!payload || payload.senderId === SCREEN_ID) return;
  hasReceivedRemoteState = true;
  clearTimeout(requestRetryTimer);

  const incomingSettings = pickSyncSettings(payload.settings);
  const incomingSettingsAt = Number(payload.settingsUpdatedAt) || 0;
  if (incomingSettings && incomingSettingsAt > settingsTimestamp) {
    settingsTimestamp = incomingSettingsAt;
    writeMetaTimestamp(getLocalStorage(), SETTINGS_SYNC_META_KEY, incomingSettingsAt);
    try {
      localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(incomingSettings));
    } catch {
      // Ignora
    }
    subscribers.forEach((sub) => {
      sub.onSettingsChange?.(incomingSettings, incomingSettingsAt);
    });
  }

  const rawIncomingScene = pickSyncScene(payload.scene);
  const incomingScene =
    rawIncomingScene && payload.isSnapshot ? { ...rawIncomingScene, isPlaying: true } : rawIncomingScene;
  const incomingSceneAt = Number(payload.sceneUpdatedAt) || 0;
  if (incomingScene && incomingSceneAt > sceneTimestamp) {
    sceneTimestamp = incomingSceneAt;
    persistSceneLocally(incomingScene, incomingSceneAt);
    subscribers.forEach((sub) => {
      sub.onSceneChange?.(incomingScene, incomingSceneAt);
    });
  }

  const incomingPlaylist = pickSyncPlaylist(payload.playlist);
  const incomingPlaylistAt = Number(payload.playlistUpdatedAt) || 0;
  if (incomingPlaylist && incomingPlaylistAt > playlistTimestamp) {
    playlistTimestamp = incomingPlaylistAt;
    writeMetaTimestamp(getLocalStorage(), MUSIC_SYNC_META_KEY, incomingPlaylistAt);
    persistMergedMusicLocally(incomingPlaylist);
    subscribers.forEach((sub) => {
      sub.onPlaylistChange?.(incomingPlaylist, incomingPlaylistAt);
    });
  }
}

function sendCurrentSnapshotToPeers() {
  for (const sub of subscribers) {
    const snapshot = sub.getSnapshot?.();
    if (!snapshot) continue;

    const cleanSettings =
      settingsTimestamp > 0 ? pickSyncSettings(snapshot.settings) : null;
    const cleanScene =
      sceneTimestamp > 0 ? pickSyncScene(snapshot.scene) : null;
    const cleanPlaylist =
      playlistTimestamp > 0 ? pickSyncPlaylist(snapshot.music) : null;

    if (!cleanSettings && !cleanScene && !cleanPlaylist) continue;

    emitBroadcastTransport('tv_sync', {
      senderId: SCREEN_ID,
      isSnapshot: true,
      settings: cleanSettings,
      settingsUpdatedAt: cleanSettings ? settingsTimestamp : 0,
      scene: cleanScene,
      sceneUpdatedAt: cleanScene ? sceneTimestamp : 0,
      playlist: cleanPlaylist,
      playlistUpdatedAt: cleanPlaylist ? playlistTimestamp : 0,
    });
    break;
  }
}

function handleUnload() {
  try {
    broadcastChannel?.postMessage({
      event: 'peer_bye',
      payload: { screenId: SCREEN_ID },
    });
  } catch {
    // Ignora
  }
  try {
    supabaseBroadcastChannel?.untrack();
  } catch {
    // Ignora
  }
}

function ensureTransportsStarted() {
  if (typeof window === 'undefined') return;

  if (typeof window !== 'undefined') {
    window.__tvSyncDebug = () => tvSyncService.getDebugTelemetry();
  }

  if (!unloadBound) {
    unloadBound = true;
    window.addEventListener('beforeunload', handleUnload);
  }

  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', syncPresenceTrack);
  }

  if (!broadcastChannel && typeof BroadcastChannel !== 'undefined') {
    try {
      broadcastChannel = new BroadcastChannel(LOCAL_BROADCAST_NAME);
      broadcastChannel.onmessage = (event) => {
        const msg = event?.data;
        if (!msg) return;
        if (msg.event === 'tv_sync') {
          applyIncomingPayload(msg.payload);
        } else if (msg.event === 'menu_refresh') {
          if (msg.payload?.senderId !== SCREEN_ID) {
            subscribers.forEach((sub) => sub.onMenuRefresh?.());
          }
        } else if (msg.event === 'music_progress') {
          if (msg.payload?.senderId !== SCREEN_ID) {
            subscribers.forEach((sub) => sub.onMusicProgress?.(msg.payload));
          }
        } else if (msg.event === 'music_command') {
          if (msg.payload?.senderId !== SCREEN_ID) {
            subscribers.forEach((sub) => sub.onMusicCommand?.(msg.payload));
          }
        } else if (msg.event === 'request_state' && msg.payload?.requesterId !== SCREEN_ID) {
          sendCurrentSnapshotToPeers();
        } else if (msg.event === 'peer_heartbeat' && msg.payload?.screenId && msg.payload.screenId !== SCREEN_ID) {
          localPeers.set(msg.payload.screenId, {
            joinedAt: Number(msg.payload.joinedAt) || 0,
            editing: Boolean(msg.payload.editing),
            hidden: Boolean(msg.payload.hidden),
            eligibleLeader: msg.payload.eligibleLeader !== false,
            seenAt: Date.now(),
          });
          recomputeLeaderState();
        } else if (msg.event === 'peer_bye' && msg.payload?.screenId) {
          localPeers.delete(msg.payload.screenId);
          recomputeLeaderState();
        }
      };

      clearInterval(localHeartbeatTimer);
      localHeartbeatTimer = setInterval(() => {
        if (!supabasePresenceReady) {
          syncPresenceTrack();
        } else {
          recomputeLeaderState();
        }
      }, 2200);
      syncPresenceTrack();
    } catch {
      broadcastChannel = null;
    }
  }

  if (isSupabaseConfigured && supabase && !supabaseBroadcastChannel) {
    supabaseBroadcastJoined = false;
    supabasePresenceReady = false;
    supabaseBroadcastChannel = supabase
      .channel(SUPABASE_BROADCAST_CHANNEL, {
        config: {
          broadcast: { self: false },
          presence: { key: SCREEN_ID },
        },
      })
      .on('broadcast', { event: 'tv_sync' }, ({ payload }) => {
        debugTelemetry.recvCount += 1;
        debugTelemetry.lastRecvAt = Date.now();
        debugTelemetry.lastRecvFrom = payload?.senderId || null;
        applyIncomingPayload(payload);
      })
      .on('broadcast', { event: 'menu_refresh' }, ({ payload }) => {
        if (payload?.senderId === SCREEN_ID) return;
        subscribers.forEach((sub) => sub.onMenuRefresh?.());
      })
      .on('broadcast', { event: 'music_progress' }, ({ payload }) => {
        if (payload?.senderId === SCREEN_ID) return;
        subscribers.forEach((sub) => sub.onMusicProgress?.(payload));
      })
      .on('broadcast', { event: 'music_command' }, ({ payload }) => {
        if (payload?.senderId === SCREEN_ID) return;
        subscribers.forEach((sub) => sub.onMusicCommand?.(payload));
      })
      .on('broadcast', { event: 'request_state' }, ({ payload }) => {
        if (!payload || payload.requesterId === SCREEN_ID) return;
        debugTelemetry.reqRecvCount += 1;
        const delay = 80 + Math.floor(Math.random() * 180);
        setTimeout(() => {
          sendCurrentSnapshotToPeers();
        }, delay);
      })
      .on('presence', { event: 'sync' }, () => {
        supabasePresenceReady = true;
        debugTelemetry.presenceReady = true;
        try {
          debugTelemetry.presenceKeys = Object.keys(supabaseBroadcastChannel.presenceState() || {});
        } catch {
          debugTelemetry.presenceKeys = [];
        }
        recomputeLeaderState();
      })
      .subscribe((status) => {
        debugTelemetry.status = status;
        if (status === 'SUBSCRIBED') {
          supabaseBroadcastJoined = true;
          notifyStatus('connected');
          syncPresenceTrack();
          if (hasPendingBroadcast) {
            hasPendingBroadcast = false;
            sendCurrentSnapshotToPeers();
          }
          emitBroadcastTransport('request_state', { requesterId: SCREEN_ID });
          clearTimeout(requestRetryTimer);
          requestRetryTimer = setTimeout(() => {
            if (!hasReceivedRemoteState && supabaseBroadcastJoined) {
              emitBroadcastTransport('request_state', { requesterId: SCREEN_ID });
            }
          }, 1500);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          supabaseBroadcastJoined = false;
          supabasePresenceReady = false;
          notifyStatus('local');
          recomputeLeaderState();
        }
      });

    // Consulta inicial opcional da tabela persistente `tv_sync_state`
    if (dbTableState === 'unknown' || dbTableState === 'ready') {
      Promise.resolve(
        supabase
          .from(TV_SYNC_TABLE)
          .select('*')
          .eq('id', TV_SYNC_ROW_ID)
          .maybeSingle()
      )
        .then(({ data, error }) => {
          if (isMissingTableError(error)) {
            dbTableState = 'missing';
            return;
          }
          if (error) return;

          dbTableState = 'ready';
          if (data) {
            applyIncomingPayload({
              senderId: data.updated_by || 'db-seed',
              isSnapshot: true,
              settings: data.settings,
              settingsUpdatedAt: Number(data.settings_updated_at) || 0,
              scene: data.scene,
              sceneUpdatedAt: Number(data.scene_updated_at) || 0,
              playlist: data.playlist,
              playlistUpdatedAt: Number(data.playlist_updated_at) || 0,
            });
          }

          if (!supabaseDbChannel) {
            supabaseDbChannel = supabase
              .channel(SUPABASE_DB_CHANNEL)
              .on(
                'postgres_changes',
                {
                  event: '*',
                  schema: 'public',
                  table: TV_SYNC_TABLE,
                  filter: `id=eq.${TV_SYNC_ROW_ID}`,
                },
                (change) => {
                  const row = change?.new;
                  if (!row || row.updated_by === SCREEN_ID) return;
                  applyIncomingPayload({
                    senderId: row.updated_by || 'db-change',
                    settings: row.settings,
                    settingsUpdatedAt: Number(row.settings_updated_at) || 0,
                    scene: row.scene,
                    sceneUpdatedAt: Number(row.scene_updated_at) || 0,
                    playlist: row.playlist,
                    playlistUpdatedAt: Number(row.playlist_updated_at) || 0,
                  });
                }
              )
              .subscribe();
          }
        })
        .catch(() => {
          // Mantém Realtime Broadcast ativo mesmo sem rede na tabela
        });
    }
  } else if (!isSupabaseConfigured) {
    notifyStatus('local');
  }
}

function teardownTransportsIfIdle() {
  if (subscribers.size > 0) return;

  clearTimeout(dbWriteTimer);
  clearTimeout(requestRetryTimer);
  clearInterval(localHeartbeatTimer);
  hasReceivedRemoteState = false;
  supabasePresenceReady = false;
  localPeers.clear();

  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({
        event: 'peer_bye',
        payload: { screenId: SCREEN_ID },
      });
      broadcastChannel.close();
    } catch {
      // Ignora
    }
    broadcastChannel = null;
  }

  if (supabaseBroadcastChannel && supabase) {
    supabase.removeChannel(supabaseBroadcastChannel);
    supabaseBroadcastChannel = null;
    supabaseBroadcastJoined = false;
  }

  if (supabaseDbChannel && supabase) {
    supabase.removeChannel(supabaseDbChannel);
    supabaseDbChannel = null;
  }
}

export const tvSyncService = {
  getLeaderState() {
    return leaderState;
  },

  getDebugTelemetry() {
    return {
      ...debugTelemetry,
      joinedAt: SCREEN_JOINED_AT,
      settingsTimestamp,
      sceneTimestamp,
      playlistTimestamp,
      leaderState,
    };
  },

  setEditing(isEditing) {
    const next = Boolean(isEditing);
    if (next === localEditing) return;
    localEditing = next;
    syncPresenceTrack();
  },

  publishSettings(settings, { scene } = {}) {
    const cleanSettings = pickSyncSettings(settings);
    if (!cleanSettings) return;

    const nextSettingsTs = Math.max(Date.now(), settingsTimestamp + 1);
    settingsTimestamp = nextSettingsTs;
    writeMetaTimestamp(getLocalStorage(), SETTINGS_SYNC_META_KEY, nextSettingsTs);

    const payload = {
      senderId: SCREEN_ID,
      settings: cleanSettings,
      settingsUpdatedAt: nextSettingsTs,
    };

    const dbPatch = {
      settings: cleanSettings,
      settings_updated_at: nextSettingsTs,
    };

    const cleanScene = scene ? pickSyncScene(scene) : null;
    if (cleanScene) {
      const nextSceneTs = Math.max(Date.now(), sceneTimestamp + 1);
      sceneTimestamp = nextSceneTs;
      persistSceneLocally(cleanScene, nextSceneTs);
      payload.scene = cleanScene;
      payload.sceneUpdatedAt = nextSceneTs;
      dbPatch.scene = cleanScene;
      dbPatch.scene_updated_at = nextSceneTs;
    }

    emitBroadcastTransport('tv_sync', payload);
    queueDbPersist(dbPatch);
  },

  publishScene(scene) {
    const cleanScene = pickSyncScene(scene);
    if (!cleanScene) return;

    const nextTs = Math.max(Date.now(), sceneTimestamp + 1);
    sceneTimestamp = nextTs;
    persistSceneLocally(cleanScene, nextTs);

    emitBroadcastTransport('tv_sync', {
      senderId: SCREEN_ID,
      scene: cleanScene,
      sceneUpdatedAt: nextTs,
    });

    queueDbPersist({
      scene: cleanScene,
      scene_updated_at: nextTs,
    });
  },

  publishPlaylist(musicState) {
    const cleanPlaylist = pickSyncPlaylist(musicState);
    if (!cleanPlaylist) return;

    const nextTs = Math.max(Date.now(), playlistTimestamp + 1);
    playlistTimestamp = nextTs;
    writeMetaTimestamp(getLocalStorage(), MUSIC_SYNC_META_KEY, nextTs);

    emitBroadcastTransport('tv_sync', {
      senderId: SCREEN_ID,
      playlist: cleanPlaylist,
      playlistUpdatedAt: nextTs,
    });

    queueDbPersist({
      playlist: cleanPlaylist,
      playlist_updated_at: nextTs,
    });
  },

  publishMusicProgress(progress) {
    if (!progress || typeof progress !== 'object') return;
    emitBroadcastTransport('music_progress', {
      senderId: SCREEN_ID,
      trackId: progress.trackId ? String(progress.trackId) : '',
      title: progress.title ? String(progress.title) : '',
      currentTime: Math.max(0, Number(progress.currentTime) || 0),
      duration: Math.max(0, Number(progress.duration) || 0),
      isPlaying: Boolean(progress.isPlaying),
      isLive: Boolean(progress.isLive),
      autoplayBlocked: Boolean(progress.autoplayBlocked),
      errorMessage: progress.errorMessage ? String(progress.errorMessage) : '',
      updatedAt: Date.now(),
    });
  },

  publishMusicCommand(command) {
    if (!command || typeof command !== 'object') return;
    emitBroadcastTransport('music_command', {
      senderId: SCREEN_ID,
      ...command,
      issuedAt: Date.now(),
    });
  },

  publishMenuRefresh() {
    if (typeof window === 'undefined') return;
    if (broadcastChannel || (supabaseBroadcastChannel && supabaseBroadcastJoined)) {
      emitBroadcastTransport('menu_refresh', { senderId: SCREEN_ID, updatedAt: Date.now() });
      return;
    }

    // Caso publicado a partir do /admin sem uma TV montada nesta aba, envia por canal rápido
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const tmpLocal = new BroadcastChannel(LOCAL_BROADCAST_NAME);
        tmpLocal.postMessage({
          event: 'menu_refresh',
          payload: { senderId: SCREEN_ID, updatedAt: Date.now() },
        });
        tmpLocal.close();
      }
    } catch {
      // Ignora
    }

    if (isSupabaseConfigured && supabase) {
      const tmpSupa = supabase.channel(SUPABASE_BROADCAST_CHANNEL, {
        config: { broadcast: { self: false } },
      });
      tmpSupa.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          tmpSupa
            .send({
              type: 'broadcast',
              event: 'menu_refresh',
              payload: { senderId: SCREEN_ID, updatedAt: Date.now() },
            })
            .finally(() => {
              setTimeout(() => supabase.removeChannel(tmpSupa), 350);
            });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          supabase.removeChannel(tmpSupa);
        }
      });
    }
  },

  subscribe(handlers, { passive = false } = {}) {
    const entry = { ...handlers, passive: Boolean(passive) };
    subscribers.add(entry);
    ensureTransportsStarted();
    syncPresenceTrack();

    // Pede estado atualizado a outras abas locais ou telas ativas
    emitBroadcastTransport('request_state', { requesterId: SCREEN_ID });

    const handleStorage = (event) => {
      if (event.key === TV_SETTINGS_STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          const metaTs =
            readMetaTimestamp(getLocalStorage(), SETTINGS_SYNC_META_KEY) || Date.now();
          applyIncomingPayload({
            senderId: 'storage-tab',
            settings: parsed,
            settingsUpdatedAt: metaTs,
          });
        } catch {
          // Ignora
        }
      } else if (event.key === YOUTUBE_MUSIC_STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          const metaTs =
            readMetaTimestamp(getLocalStorage(), MUSIC_SYNC_META_KEY) || Date.now();
          applyIncomingPayload({
            senderId: 'storage-tab',
            playlist: parsed,
            playlistUpdatedAt: metaTs,
          });
        } catch {
          // Ignora
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorage);
    }

    return () => {
      subscribers.delete(entry);
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorage);
      }
      if (subscribers.size > 0) {
        syncPresenceTrack();
      }
      teardownTransportsIfIdle();
    };
  },
};
