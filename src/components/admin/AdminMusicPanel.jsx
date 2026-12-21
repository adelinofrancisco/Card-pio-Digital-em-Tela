import { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { parseYouTubeInput } from '../../lib/youtubeMusic';

function formatMusicTime(rawSeconds) {
  const total = Math.max(0, Math.floor(Number(rawSeconds) || 0));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

/**
 * Painel seguro dentro do /admin para gerir a música ambiente e playlist sincronizada das TVs.
 */
export default function AdminMusicPanel({ music, syncStatus, peerCount }) {
  const [queryInput, setQueryInput] = useState('');
  const [formError, setFormError] = useState('');
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(music.apiKey || '');

  useEffect(() => {
    setApiKeyDraft(music.apiKey || '');
  }, [music.apiKey]);

  const parsedLink = useMemo(() => parseYouTubeInput(queryInput), [queryInput]);

  const filteredTracks = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    if (!q || parsedLink) return music.tracks;
    return music.tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.tags && t.tags.toLowerCase().includes(q))
    );
  }, [music.tracks, queryInput, parsedLink]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const trimmed = queryInput.trim();
    if (!trimmed) {
      setFormError('Escreva o nome de uma música ou cole um link do YouTube.');
      return;
    }

    if (parsedLink) {
      const res = await music.addYouTubeLink(trimmed);
      if (!res.ok) {
        setFormError(res.error || 'Link do YouTube inválido.');
        return;
      }
      setQueryInput('');
      music.clearSearch();
      return;
    }

    await music.performYouTubeSearch(trimmed);
  };

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    music.updateApiKey(apiKeyDraft);
    setShowApiConfig(false);
    if (queryInput.trim() && !parsedLink && apiKeyDraft.trim()) {
      music.performYouTubeSearch(queryInput.trim());
    }
  };

  const isWantPlaying = Boolean(music.wantAutoPlay);
  const progress = music.playbackProgress || {};
  const duration = Math.max(0, Number(progress.duration) || 0);
  const currentTime =
    duration > 0
      ? Math.min(Math.max(0, Number(progress.currentTime) || 0), duration)
      : Math.max(0, Number(progress.currentTime) || 0);
  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const isLiveStream = Boolean(progress.isLive) && duration === 0 && Boolean(progress.updatedAt);
  const canSeek = duration > 0 && peerCount > 0;

  return (
    <div className="space-y-5">
      {/* 1. Comando Remoto de Reprodução nas TVs */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  syncStatus === 'connected'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                }`}
              >
                <Radio className="h-3 w-3" />
                <span>
                  {syncStatus === 'connected'
                    ? 'Comando de áudio ligado às TVs'
                    : 'Sincronização local de áudio'}
                </span>
              </span>
              {peerCount > 0 && (
                <span className="rounded-full border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-300">
                  {peerCount} {peerCount === 1 ? 'TV conectada' : 'TVs conectadas'}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-2.5">
              <Music2 className="h-5 w-5 shrink-0 text-amber-400" />
              <h2 className="truncate text-base font-extrabold text-stone-50">
                {music.displayTitle}
              </h2>
            </div>

            <p className="mt-1 text-xs text-stone-400">
              {isWantPlaying
                ? music.isShuffled
                  ? 'Estado enviado às TVs: A tocar em modo aleatório (o áudio toca diretamente nas TVs).'
                  : 'Estado enviado às TVs: A tocar via YouTube.'
                : 'Estado enviado às TVs: Música em pausa.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={music.prevTrack}
              title="Faixa anterior nas TVs"
              className="rounded-xl border border-stone-700 bg-stone-900/80 p-2.5 text-stone-200 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={music.togglePlay}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                isWantPlaying
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-amber-400 text-stone-950 shadow-md hover:bg-amber-300'
              }`}
            >
              {isWantPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isWantPlaying ? 'Pausar Música nas TVs' : 'Tocar Música nas TVs'}</span>
            </button>

            <button
              type="button"
              onClick={() => music.nextTrack(true)}
              title="Próxima faixa nas TVs"
              className="rounded-xl border border-stone-700 bg-stone-900/80 p-2.5 text-stone-200 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={music.toggleShuffle}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                music.isShuffled
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                  : 'border-stone-700 bg-stone-900/80 text-stone-300 hover:border-stone-600'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Aleatório</span>
            </button>
          </div>
        </div>

        {/* Barra de Progresso do Leitor (sincronizada com as TVs) */}
        <div className="mt-4 border-t border-stone-800/80 pt-3.5">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="font-mono text-stone-300">
              {progress.updatedAt ? formatMusicTime(currentTime) : '--:--'}
            </span>
            <span className="truncate text-stone-400">
              {progress.autoplayBlocked ? (
                <span className="font-bold text-amber-300">
                  A TV aguarda clique em &ldquo;Ativar som na TV&rdquo; para desbloquear áudio
                </span>
              ) : progress.errorMessage ? (
                <span className="font-bold text-red-300">{progress.errorMessage}</span>
              ) : isLiveStream ? (
                <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Em direto · TV
                </span>
              ) : peerCount === 0 ? (
                'Abra o Ecrã TV (/) para reproduzir e acompanhar o avanço em tempo real'
              ) : progress.isPlaying ? (
                'A reproduzir em tempo real nas TVs'
              ) : isWantPlaying ? (
                'A carregar áudio nas TVs...'
              ) : (
                'Em pausa'
              )}
            </span>
            <span className="font-mono text-stone-400">
              {isLiveStream
                ? 'AO VIVO'
                : duration > 0
                  ? formatMusicTime(duration)
                  : '--:--'}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={duration > 0 ? Math.floor(duration) : 100}
            value={duration > 0 ? Math.floor(currentTime) : 0}
            disabled={!canSeek}
            onChange={(e) => music.seekTo?.(Number(e.target.value))}
            aria-label="Barra de progresso da música nas TVs"
            style={{
              background:
                isLiveStream && progress.isPlaying
                  ? 'linear-gradient(90deg, #10b981 0%, #fbbf24 50%, #10b981 100%)'
                  : `linear-gradient(to right, #fbbf24 0%, #fbbf24 ${progressPct}%, #292524 ${progressPct}%, #292524 100%)`,
            }}
            className="h-2 w-full cursor-pointer appearance-none rounded-full accent-amber-400 disabled:cursor-not-allowed disabled:opacity-65"
          />
        </div>

        {/* Controlo de Volume das TVs */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-stone-800 pt-4">
          <button
            type="button"
            onClick={music.toggleMute}
            aria-label={music.isMuted ? 'Ativar som nas TVs' : 'Silenciar TVs'}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              music.isMuted
                ? 'border-red-500/40 bg-red-500/15 text-red-300'
                : 'border-stone-700 bg-stone-900/80 text-stone-200 hover:border-amber-400/50'
            }`}
          >
            {music.isMuted || music.volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-400" />
            )}
            <span>{music.isMuted ? 'Sem som' : 'Volume TV'}</span>
          </button>

          <input
            type="range"
            min={0}
            max={100}
            value={music.isMuted ? 0 : music.volume}
            onChange={(e) => music.setVolume(e.target.value)}
            aria-label="Volume de áudio das TVs"
            className="h-1.5 flex-1 max-w-xs cursor-pointer accent-amber-400"
          />
          <span className="w-10 text-right font-mono text-xs font-bold text-stone-300">
            {music.isMuted ? '0%' : `${music.volume}%`}
          </span>
        </div>
      </section>

      {/* 2. Pesquisar ou Adicionar Link do YouTube */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
            Adicionar Música ou Playlist do YouTube
          </label>
          {!music.hasEnvApiKey && (
            <button
              type="button"
              onClick={() => setShowApiConfig((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-stone-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <KeyRound className="h-3 w-3 text-amber-400" />
              <span>Chave YouTube API</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Cole um link do YouTube (vídeo ou playlist) ou pesquise um nome..."
              className="min-w-0 flex-1 rounded-xl border border-stone-700 bg-stone-900/80 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={music.addingTrack || music.isSearching}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-stone-950 shadow-md transition hover:bg-amber-400 disabled:opacity-60"
            >
              {music.addingTrack || music.isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : parsedLink ? (
                <Plus className="h-4 w-4" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              <span>{parsedLink ? 'Adicionar e Tocar' : 'Pesquisar'}</span>
            </button>
          </div>
          {formError && <p className="text-xs font-semibold text-red-300">{formError}</p>}
        </form>

        {showApiConfig && !music.hasEnvApiKey && (
          <form
            onSubmit={handleSaveApiKey}
            className="mt-3 rounded-xl border border-amber-400/25 bg-black/35 p-3"
          >
            <p className="text-xs text-stone-300">
              Cole uma chave gratuita da <strong className="text-amber-300">YouTube Data API v3</strong> para pesquisar diretamente:
            </p>
            <div className="mt-2 flex gap-2">
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="AIza..."
                aria-label="Chave YouTube Data API v3"
                className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-black/50 px-3 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-stone-950 hover:bg-amber-300"
              >
                Guardar
              </button>
            </div>
          </form>
        )}

        {music.searchError === 'NO_API_KEY' && queryInput.trim() && !parsedLink && (
          <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
            <p>
              Para pesquisar sem chave API v3, abra a pesquisa no YouTube e cole o link no campo acima:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(queryInput.trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#E5383B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#c8232c]"
              >
                <span>Pesquisar no YouTube</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setShowApiConfig(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/15"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Inserir chave API</span>
              </button>
            </div>
          </div>
        )}

        {music.searchError && music.searchError !== 'NO_API_KEY' && (
          <p className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {music.searchError}
          </p>
        )}

        {music.searchResults.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Resultados do YouTube
              </span>
              <button
                type="button"
                onClick={music.clearSearch}
                className="text-xs font-semibold text-stone-400 hover:text-white"
              >
                Limpar
              </button>
            </div>
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {music.searchResults.map((item) => (
                <div
                  key={item.ytId}
                  className="flex items-center gap-3 rounded-xl border border-stone-800 bg-stone-900/70 p-2"
                >
                  {item.thumbnail && (
                    <img
                      src={item.thumbnail}
                      alt=""
                      className="h-10 w-14 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => music.addYouTubeLink(item.url, item.title, true)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-xs font-bold text-white">
                      {item.title}
                    </span>
                    <span className="block truncate text-[11px] text-stone-400">
                      {item.channel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => music.addYouTubeLink(item.url, item.title, false)}
                    className="shrink-0 rounded-lg border border-stone-700 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:border-amber-400"
                  >
                    + Fila
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Estações & Playlist Sincronizada */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
            <ListMusic className="h-4 w-4" />
            <span>Estações &amp; Fila ({filteredTracks.length})</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={music.playRandomNow}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Tocar Aleatório</span>
            </button>
            <button
              type="button"
              onClick={music.resetDefaultTracks}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-stone-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Repor Lista</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {filteredTracks.length === 0 ? (
            <p className="rounded-xl border border-stone-800 bg-stone-900/50 px-3.5 py-3 text-xs text-stone-400">
              Nenhuma estação local corresponde a "{queryInput}". Prima{' '}
              <strong className="text-stone-200">Pesquisar</strong> para procurar no YouTube.
            </p>
          ) : (
            filteredTracks.map((track) => {
              const isSelected = track.id === music.activeTrack?.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                    isSelected
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-100'
                      : 'border-stone-800 bg-stone-900/60 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => music.selectTrack(track.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <Music2
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-amber-400' : 'text-stone-400'
                      }`}
                    />
                    <span className="truncate text-sm font-bold">{track.title}</span>
                    {track.kind === 'playlist' && (
                      <span className="shrink-0 rounded bg-black/40 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                        Playlist
                      </span>
                    )}
                    {isSelected && (
                      <span className="shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-stone-950">
                        Ativa
                      </span>
                    )}
                  </button>

                  {music.tracks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => music.removeTrack(track.id)}
                      title="Remover da lista"
                      aria-label={`Remover ${track.title}`}
                      className="shrink-0 rounded-lg p-1.5 text-stone-400 transition hover:bg-red-500/20 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
