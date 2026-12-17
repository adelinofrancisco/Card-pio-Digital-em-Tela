import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  KeyRound,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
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

function EqualizerBars({ active, colorClass = 'bg-amber-400' }) {
  return (
    <span className="tv-music-eq inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      <span
        className={`w-[2.5px] rounded-full ${colorClass} ${
          active ? 'animate-music-eq-1' : 'h-[35%] opacity-55'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full ${colorClass} ${
          active ? 'animate-music-eq-2' : 'h-[70%] opacity-55'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full ${colorClass} ${
          active ? 'animate-music-eq-3' : 'h-[48%] opacity-55'
        }`}
      />
    </span>
  );
}

export default function YouTubeMusicControl({ music, theme }) {
  const [open, setOpen] = useState(false);
  const [queryInput, setQueryInput] = useState('');
  const [formError, setFormError] = useState('');
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(music.apiKey || '');
  const containerRef = useRef(null);

  useEffect(() => {
    setApiKeyDraft(music.apiKey || '');
  }, [music.apiKey]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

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

  const eqColor =
    music.isPlaying && !music.isMuted
      ? theme.isLight
        ? 'bg-emerald-600'
        : 'bg-amber-400'
      : theme.isLight
        ? 'bg-[#28110B]'
        : 'bg-white';

  const statusText = music.autoplayBlocked
    ? 'Toque para ativar o áudio na TV'
    : music.isBuffering
      ? 'A carregar do YouTube...'
      : music.isPlaying
        ? music.isShuffled
          ? 'A tocar em modo aleatório'
          : 'A tocar via YouTube'
        : 'Em pausa';

  return (
    <div ref={containerRef} className="relative flex items-center">
      {/* Cápsula compacta do reprodutor na barra superior */}
      <div
        className={`tv-music-pill inline-flex items-center rounded-xl border transition ${
          music.autoplayBlocked
            ? 'border-amber-300 bg-amber-400/20 ring-1 ring-amber-300/60'
            : music.isPlaying
              ? theme.isLight
                ? 'border-emerald-700/30 bg-emerald-500/15 text-[#1F120D]'
                : 'border-amber-400/40 bg-black/35 text-white'
              : theme.controlBg
        }`}
      >
        {/* Play / Pause música */}
        <button
          type="button"
          onClick={music.togglePlay}
          title={
            music.autoplayBlocked
              ? 'Ativar som do YouTube (M)'
              : music.isPlaying
                ? 'Pausar música (M)'
                : 'Tocar música ambiente do YouTube (M)'
          }
          aria-label={
            music.isPlaying ? 'Pausar música ambiente' : 'Tocar música ambiente do YouTube'
          }
          className={`tv-music-btn inline-flex items-center justify-center rounded-l-xl p-1.5 transition ${
            music.autoplayBlocked
              ? 'animate-pulse text-amber-300 hover:text-white'
              : music.isPlaying
                ? theme.isLight
                  ? 'text-emerald-700 hover:bg-emerald-500/20'
                  : 'text-amber-300 hover:bg-white/10'
                : 'hover:bg-white/10'
          }`}
        >
          {music.isBuffering ? (
            <Loader2 className="tv-header-icon h-3.5 w-3.5 animate-spin text-amber-300" />
          ) : music.isPlaying ? (
            <Pause className="tv-header-icon h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="tv-header-icon h-3.5 w-3.5 fill-current" />
          )}
        </button>

        {/* Título + abertura do painel de pesquisa/fila */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          title={`Música YouTube: ${music.displayTitle} (Clique para pesquisar ou alterar)`}
          className="tv-music-title-btn inline-flex items-center gap-1.5 px-1.5 py-1 text-left transition hover:bg-white/10"
        >
          {music.isPlaying ? (
            <EqualizerBars active={!music.isMuted} colorClass={eqColor} />
          ) : (
            <Music2
              className={`tv-header-icon h-3.5 w-3.5 shrink-0 ${
                theme.isLight ? 'text-amber-700' : 'text-amber-300'
              }`}
            />
          )}
          <span className="tv-music-label hidden max-w-[140px] truncate text-xs font-bold sm:inline-block xl:max-w-[280px]">
            {music.autoplayBlocked ? 'Ligar som' : music.displayTitle}
          </span>
          <ChevronDown
            className={`tv-music-chevron h-3 w-3 shrink-0 opacity-70 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Modo aleatório rápido */}
        <button
          type="button"
          onClick={music.toggleShuffle}
          title={
            music.isShuffled
              ? 'Modo aleatório ativo (clique para tocar em ordem)'
              : 'Ativar modo aleatório'
          }
          aria-label="Alternar modo aleatório"
          aria-pressed={music.isShuffled}
          className={`tv-music-btn hidden items-center justify-center p-1.5 transition hover:bg-white/10 lg:inline-flex ${
            music.isShuffled
              ? theme.isLight
                ? 'text-emerald-700'
                : 'text-amber-300'
              : 'opacity-65 hover:opacity-100'
          }`}
        >
          <Shuffle className="tv-header-icon h-3.5 w-3.5" />
        </button>

        {/* Próxima estação / música */}
        {music.tracks.length > 1 && (
          <button
            type="button"
            onClick={() => music.nextTrack(true)}
            title={music.isShuffled ? 'Próxima música aleatória' : 'Próxima música'}
            aria-label="Próxima música"
            className="tv-music-btn hidden items-center justify-center p-1.5 opacity-80 transition hover:bg-white/10 hover:opacity-100 md:inline-flex"
          >
            <SkipForward className="tv-header-icon h-3.5 w-3.5" />
          </button>
        )}

        {/* Silenciar / Ativar áudio */}
        <button
          type="button"
          onClick={music.toggleMute}
          title={music.isMuted || music.volume === 0 ? 'Ativar som' : 'Silenciar música'}
          aria-label={music.isMuted || music.volume === 0 ? 'Ativar som' : 'Silenciar música'}
          className={`tv-music-btn inline-flex items-center justify-center rounded-r-xl p-1.5 transition hover:bg-white/10 ${
            music.isMuted || music.volume === 0 ? 'text-red-300' : 'opacity-85 hover:opacity-100'
          }`}
        >
          {music.isMuted || music.volume === 0 ? (
            <VolumeX className="tv-header-icon h-3.5 w-3.5" />
          ) : (
            <Volume2 className="tv-header-icon h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Painel flutuante de pesquisa e gestão da música YouTube */}
      {open && (
        <div
          role="dialog"
          aria-label="Reprodutor de Música YouTube"
          className="fixed left-3 top-14 z-50 max-h-[calc(100vh-4.25rem)] w-[min(94vw,390px)] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#1a0b09]/95 p-4 text-stone-100 shadow-2xl backdrop-blur-xl sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-[390px]"
        >
          {/* Estado atual e controlos principais */}
          <div className="flex items-start justify-between gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                <EqualizerBars active={music.isPlaying && !music.isMuted} />
                <span>{statusText}</span>
              </div>
              <p className="mt-1 truncate text-sm font-extrabold text-white" title={music.displayTitle}>
                {music.displayTitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={music.toggleShuffle}
                title={music.isShuffled ? 'Modo aleatório ligado' : 'Ativar modo aleatório'}
                aria-label="Modo aleatório"
                aria-pressed={music.isShuffled}
                className={`rounded-lg border p-1.5 transition ${
                  music.isShuffled
                    ? 'border-amber-400/60 bg-amber-400/20 text-amber-300'
                    : 'border-white/10 bg-white/5 text-stone-400 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={music.prevTrack}
                title="Anterior"
                aria-label="Música anterior"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-stone-200 transition hover:bg-white/15"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={music.togglePlay}
                aria-label={music.isPlaying ? 'Pausar' : 'Reproduzir'}
                className="rounded-lg bg-amber-400 p-1.5 text-stone-950 transition hover:bg-amber-300"
              >
                {music.isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={() => music.nextTrack(true)}
                title={music.isShuffled ? 'Próxima aleatória' : 'Próxima música'}
                aria-label="Próxima música"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-stone-200 transition hover:bg-white/15"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {music.errorMessage && (
            <p className="mt-2.5 rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200">
              {music.errorMessage}
            </p>
          )}

          {/* Controlo de volume */}
          <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
            <button
              type="button"
              onClick={music.toggleMute}
              aria-label={music.isMuted ? 'Ativar som' : 'Silenciar'}
              className="text-amber-300 transition hover:text-amber-200"
            >
              {music.isMuted || music.volume === 0 ? (
                <VolumeX className="h-4 w-4 text-red-300" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={music.isMuted ? 0 : music.volume}
              onChange={(e) => music.setVolume(e.target.value)}
              aria-label="Volume da música"
              className="h-1.5 flex-1 cursor-pointer accent-amber-400"
            />
            <span className="w-9 text-right text-xs font-bold tabular-nums text-stone-300">
              {music.isMuted ? 0 : music.volume}%
            </span>
          </div>

          {/* Barra unificada: Pesquisar músicas OU colar link/playlist do YouTube */}
          <form onSubmit={handleSubmit} className="mt-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="yt-music-url-input"
                className="text-[11px] font-bold uppercase tracking-wider text-amber-200/80"
              >
                Pesquisar ou colar link do YouTube
              </label>
              {!music.hasEnvApiKey && (
                <button
                  type="button"
                  onClick={() => setShowApiConfig((v) => !v)}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-stone-400 transition hover:text-amber-300"
                >
                  <KeyRound className="h-3 w-3" />
                  <span>{music.apiKey ? 'API ativa' : 'Ativar pesquisa API'}</span>
                </button>
              )}
            </div>

            <div className="flex gap-1.5">
              <input
                id="yt-music-url-input"
                type="text"
                value={queryInput}
                onChange={(e) => {
                  setQueryInput(e.target.value);
                  if (formError) setFormError('');
                  if (!e.target.value.trim()) music.clearSearch();
                }}
                placeholder="Ex: bossa nova, kizomba ou link YouTube..."
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={music.addingTrack || music.isSearching}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#E5383B] px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#c8232c] disabled:opacity-60"
              >
                {music.addingTrack || music.isSearching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : parsedLink ? (
                  <Plus className="h-3.5 w-3.5" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>{parsedLink ? 'Tocar' : 'Pesquisar'}</span>
              </button>
            </div>
            {formError && <p className="mt-1 text-[11px] font-semibold text-red-300">{formError}</p>}
          </form>

          {/* Configuração opcional de chave gratuita YouTube Data API v3 para pesquisa direta */}
          {showApiConfig && !music.hasEnvApiKey && (
            <form
              onSubmit={handleSaveApiKey}
              className="mt-2.5 rounded-xl border border-amber-400/25 bg-black/35 p-2.5"
            >
              <p className="text-[11px] leading-snug text-stone-300">
                Cole uma chave gratuita da <strong className="text-amber-300">YouTube Data API v3</strong> para pesquisar qualquer música diretamente aqui:
              </p>
              <div className="mt-2 flex gap-1.5">
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="AIza..."
                  aria-label="Chave YouTube Data API v3"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-black text-stone-950 hover:bg-amber-300"
                >
                  Guardar
                </button>
              </div>
            </form>
          )}

          {/* Aviso claro se pesquisou texto sem API Key configurada */}
          {music.searchError === 'NO_API_KEY' && queryInput.trim() && !parsedLink && (
            <div className="mt-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
              <p className="leading-snug">
                O YouTube exige uma chave gratuita da API v3 para pesquisas ao vivo em sites externos. Sem chave, pode abrir a pesquisa no YouTube e colar o link acima:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(queryInput.trim())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E5383B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#c8232c]"
                >
                  <span>Abrir pesquisa no YouTube</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setShowApiConfig(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400/15"
                >
                  <KeyRound className="h-3 w-3" />
                  <span>Inserir chave API</span>
                </button>
              </div>
            </div>
          )}

          {music.searchError && music.searchError !== 'NO_API_KEY' && (
            <p className="mt-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200">
              {music.searchError}
            </p>
          )}

          {/* Resultados da pesquisa ao vivo no YouTube */}
          {music.searchResults.length > 0 && (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Resultados do YouTube
                </span>
                <button
                  type="button"
                  onClick={music.clearSearch}
                  className="text-[11px] font-semibold text-stone-400 hover:text-white"
                >
                  Limpar
                </button>
              </div>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
                {music.searchResults.map((item) => (
                  <div
                    key={item.ytId}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-1.5 transition hover:border-amber-400/40"
                  >
                    {item.thumbnail && (
                      <img
                        src={item.thumbnail}
                        alt=""
                        className="h-9 w-12 shrink-0 rounded-lg object-cover"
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
                      <span className="block truncate text-[10px] text-stone-400">
                        {item.channel}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => music.addYouTubeLink(item.url, item.title, false)}
                      title="Adicionar à fila aleatória"
                      aria-label={`Adicionar ${item.title} à fila`}
                      className="shrink-0 rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold text-amber-200 hover:bg-white/10"
                    >
                      + Fila
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fila / Estações do restaurante */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                <ListMusic className="h-3.5 w-3.5 text-amber-400" />
                <span>Estações &amp; Fila ({filteredTracks.length})</span>
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={music.playRandomNow}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 hover:text-emerald-200"
                >
                  <Shuffle className="h-3 w-3" />
                  <span>Aleatório</span>
                </button>
                <button
                  type="button"
                  onClick={music.resetDefaultTracks}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Repor</span>
                </button>
              </div>
            </div>

            <div className="max-h-40 space-y-1 overflow-y-auto pr-0.5">
              {filteredTracks.length === 0 ? (
                <p className="rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-[11px] text-stone-400">
                  Nenhuma estação local corresponde a "{queryInput}". Prima{' '}
                  <strong className="text-stone-200">Pesquisar</strong> para procurar no YouTube.
                </p>
              ) : (
                filteredTracks.map((track) => {
                  const isSelected = track.id === music.activeTrack?.id;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition ${
                        isSelected
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-100'
                          : 'border-white/5 bg-white/5 text-stone-300 hover:border-white/15 hover:bg-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => music.selectTrack(track.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <Music2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isSelected ? 'text-amber-400' : 'text-stone-400'
                          }`}
                        />
                        <span className="truncate text-xs font-semibold">
                          {track.title}
                        </span>
                        {track.kind === 'playlist' && (
                          <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-200">
                            Playlist
                          </span>
                        )}
                      </button>

                      {music.tracks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => music.removeTrack(track.id)}
                          title="Remover da lista"
                          aria-label={`Remover ${track.title}`}
                          className="shrink-0 rounded-lg p-1 text-stone-400 transition hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-relaxed text-stone-400">
            Dica Smart TV: prima <strong className="text-stone-200">M</strong> para tocar/pausar música ou{' '}
            <strong className="text-stone-200">H</strong> para ocultar a barra mantendo o som ativo.
          </p>
        </div>
      )}
    </div>
  );
}
