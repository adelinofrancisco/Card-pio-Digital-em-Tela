import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns2,
  EyeOff,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Palette,
  Pause,
  Play,
  Settings,
} from 'lucide-react';
import YouTubeMusicControl from './YouTubeMusicControl';

export default function CarouselHeader({
  theme,
  isPlaying,
  onTogglePlay,
  onPrevSlide,
  onNextSlide,
  isFullscreen,
  onToggleFullscreen,
  layoutMode,
  onToggleLayout,
  isColorPaused,
  onToggleColorPause,
  onHideHeader,
  onOpenSettings,
  controlsDimmed,
  music,
}) {
  const [nowText, setNowText] = useState(() =>
    new Date().toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setNowText(
        new Date().toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })
      );
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header
      className={`relative z-30 border-b backdrop-blur-md transition-all duration-500 ${theme.headerBg}`}
    >
      <div
        className={`tv-shell-width tv-header-pad mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5 transition-opacity duration-500 ${
          controlsDimmed ? 'opacity-25 hover:opacity-100' : 'opacity-100'
        }`}
      >
        {/* Esquerda: Relógio e Reprodutor de Música YouTube */}
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={`tv-header-clock inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums ${theme.controlBg}`}
          >
            <Clock className="tv-header-icon h-3.5 w-3.5 text-amber-400" />
            <span>{nowText}</span>
          </div>

          {music && <YouTubeMusicControl music={music} theme={theme} />}
        </div>

        {/* Direita: Controlos do Ecrã TV */}
        <div className="tv-header-controls flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onPrevSlide}
              title="Slide anterior (Seta Esquerda)"
              aria-label="Slide anterior"
              className={`tv-header-icon-btn rounded-xl border p-2 transition ${theme.controlBg}`}
            >
              <ChevronLeft className="tv-header-icon h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              title={isPlaying ? 'Pausar carrossel (Espaço)' : 'Retomar carrossel (Espaço)'}
              aria-label={isPlaying ? 'Pausar carrossel' : 'Retomar carrossel'}
              className={`tv-header-btn inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                isPlaying
                  ? theme.controlBg
                  : 'border-amber-400 bg-amber-400 text-stone-950 shadow-md'
              }`}
            >
              {isPlaying ? <Pause className="tv-header-icon h-3.5 w-3.5" /> : <Play className="tv-header-icon h-3.5 w-3.5" />}
              <span className="hidden xl:inline">{isPlaying ? 'Pausar' : 'Continuar'}</span>
            </button>

            <button
              type="button"
              onClick={onNextSlide}
              title="Próximo slide (Seta Direita)"
              aria-label="Próximo slide"
              className={`tv-header-icon-btn rounded-xl border p-2 transition ${theme.controlBg}`}
            >
              <ChevronRight className="tv-header-icon h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleLayout}
              title="Alternar formato: Vitrine → Cinema → Grelha 3×3"
              aria-label="Alternar formato do carrossel"
              className={`tv-header-btn inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${theme.controlBg}`}
            >
              {layoutMode === 'cinema' ? (
                <MonitorPlay className="tv-header-icon h-4 w-4" />
              ) : layoutMode === 'grid' ? (
                <LayoutGrid className="tv-header-icon h-4 w-4 text-amber-400" />
              ) : (
                <Columns2 className="tv-header-icon h-4 w-4 text-amber-400" />
              )}
              <span className="hidden xl:inline">
                {layoutMode === 'cinema'
                  ? 'Cinema'
                  : layoutMode === 'grid'
                    ? 'Grelha 3×3'
                    : 'Vitrine'}
              </span>
            </button>

            {(layoutMode === 'cinema' || layoutMode === 'grid' || isColorPaused) && (
              <button
                type="button"
                onClick={onToggleColorPause}
                title={
                  isColorPaused
                    ? 'Retomar mudança automática de cor (C)'
                    : 'Pausar mudança automática de cor nesta cor (C)'
                }
                aria-label={isColorPaused ? 'Retomar mudança de cor' : 'Pausar mudança de cor'}
                className={`tv-header-btn inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                  isColorPaused
                    ? 'border-amber-300 bg-amber-400 text-stone-950 shadow-md'
                    : theme.controlBg
                }`}
              >
                {isColorPaused ? (
                  <Lock className="tv-header-icon h-3.5 w-3.5" />
                ) : (
                  <Palette className="tv-header-icon h-4 w-4 text-amber-300" />
                )}
                <span className="hidden xl:inline">
                  {isColorPaused ? 'Cor fixa' : 'Pausar cor'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Sair de Tela Cheia (F)' : 'Tela Cheia para TV (F)'}
              aria-label={isFullscreen ? 'Sair de Tela Cheia' : 'Ativar Tela Cheia'}
              className={`tv-header-icon-btn rounded-xl border p-2 transition ${theme.controlBg}`}
            >
              {isFullscreen ? <Minimize2 className="tv-header-icon h-4 w-4" /> : <Maximize2 className="tv-header-icon h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Configurações do Ecrã TV"
              aria-label="Configurações do Ecrã TV"
              className={`tv-header-icon-btn rounded-xl border p-2 transition ${theme.controlBg}`}
            >
              <Settings className="tv-header-icon h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onHideHeader}
              title="Ocultar barra superior (H)"
              aria-label="Ocultar barra superior"
              className={`tv-header-icon-btn rounded-xl border p-2 transition ${theme.controlBg}`}
            >
              <EyeOff className="tv-header-icon h-4 w-4" />
            </button>

            <Link
              to="/admin"
              title="Painel Administrativo"
              aria-label="Aceder ao painel administrativo"
              className={`tv-header-btn inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${theme.controlBg}`}
            >
              <Lock className="tv-header-icon h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
        </div>
      </div>
    </header>
  );
}
