import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { Flame } from 'lucide-react';
import { splitKwanzaParts } from '../../lib/formatters';
import { getCinemaCutoutUrl } from '../../lib/cinemaCutouts';
import { getCinemaPalette } from '../../lib/tvThemes';
import GreenLeaf from '../GreenLeaf';
import DishPhoto from './DishPhoto';
import SlideProgressBar from './SlideProgressBar';

function CinemaFloatingVisual({
  item,
  isCutout,
  src,
  isPreview = false,
}) {
  if (isCutout) {
    return (
      <img
        src={src}
        alt={isPreview ? '' : item.nome}
        className={`h-full w-full !object-contain ${
          isPreview
            ? 'drop-shadow-[0_14px_24px_rgba(0,0,0,0.35)]'
            : 'drop-shadow-[0_28px_42px_rgba(0,0,0,0.52)]'
        }`}
      />
    );
  }

  return (
    <div
      className={`tv-cinema-float-media relative flex items-center justify-center overflow-hidden ${
        isPreview
          ? 'rounded-2xl shadow-[0_14px_28px_rgba(0,0,0,0.38)]'
          : 'rounded-3xl shadow-[0_30px_60px_-14px_rgba(0,0,0,0.58)]'
      }`}
    >
      <DishPhoto
        src={item.imagem_url}
        alt={isPreview ? '' : item.nome}
        categoria={item.categoria}
        animate={false}
        className="tv-cinema-float-media !h-auto !w-auto !object-contain"
        iconClassName={isPreview ? 'h-16 w-16' : 'h-28 w-28'}
      />
    </div>
  );
}

/**
 * Modo Cinema — estilo "Digital Menu Board":
 * fundo de cor sólida, entradas coreografadas e suaves para cada elemento,
 * preço em etiqueta com contorno branco, prato em grande destaque e folhas decorativas.
 */
export default function CarouselCinemaSlide({
  items,
  activeFlatIndex,
  onSelectFlatIndex,
  intervalSeconds,
  isPlaying,
  timerKey,
  showQrBadge = false,
  qrListaUrl = '/lista',
  paletteOverride = null,
  progressBarConfig = {},
}) {
  if (!items || items.length === 0) return null;

  const safeIndex = ((activeFlatIndex % items.length) + items.length) % items.length;
  const activeItem = items[safeIndex];
  const nextIndex = (safeIndex + 1) % items.length;
  const nextItem = items.length > 1 ? items[nextIndex] : null;

  const isPratoDoDia = Boolean(activeItem.prato_do_dia);
  const activeCutoutUrl = getCinemaCutoutUrl(activeItem.imagem_url);
  const nextCutoutUrl = nextItem ? getCinemaCutoutUrl(nextItem.imagem_url) : null;
  const palette =
    paletteOverride || getCinemaPalette(isPratoDoDia ? 'Prato do Dia' : activeItem.categoria);
  const isLight = Boolean(palette.isLight);
  const price = splitKwanzaParts(activeItem.preco);

  return (
    <section
      aria-label="Menu em Modo Cinema"
      className="relative flex h-full min-h-0 w-full flex-col overflow-hidden"
    >
      {/* Selo inclinado no canto superior direito com entrada elástica */}
      <div className="tv-cinema-sticker-pos pointer-events-none absolute right-5 top-3 z-20 rotate-[8deg] sm:right-10 sm:top-5">
        <div
          key={`selo-${activeItem.id}-${safeIndex}`}
          className="animate-sticker-pop"
          style={{ animationDelay: '260ms' }}
        >
          <div
            className="tv-cinema-sticker max-w-[220px] rounded-2xl border-2 px-4 py-2 text-center shadow-[0_14px_28px_-8px_rgba(0,0,0,0.42)] sm:max-w-[280px] sm:px-5 sm:py-2.5"
            style={{
              backgroundColor: palette.sticker,
              color: palette.stickerText,
              borderColor: isLight ? 'rgba(30,20,16,0.2)' : 'rgba(255,255,255,0.9)',
            }}
          >
            {isPratoDoDia ? (
              <>
                <span className="tv-cinema-sticker-title flex items-center justify-center gap-1.5 text-xl font-black uppercase leading-none tracking-tight sm:text-3xl">
                  <Flame className="tv-hero-badge-icon h-5 w-5 sm:h-7 sm:w-7" />
                  Prato
                </span>
                <span className="tv-cinema-sticker-sub mt-1 block text-xs font-black uppercase tracking-[0.2em] sm:text-base">
                  do Dia
                </span>
              </>
            ) : (
              <>
                <span className="tv-showcase-meta block text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-80 sm:text-xs">
                  Especialidade
                </span>
                <span className="tv-cinema-sticker-cat mt-0.5 block truncate text-sm font-black uppercase leading-tight tracking-tight sm:text-lg">
                  {activeItem.categoria}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="tv-cinema-grid relative grid flex-1 min-h-0 items-center gap-6 py-4">
        {/* Texto com entrada em cascata suave: nome -> descrição -> preço */}
        <div
          key={`texto-${activeItem.id}-${safeIndex}`}
          className="tv-cinema-text-col relative z-10 order-2 flex flex-col justify-center px-3 sm:px-6"
        >
          <h2
            className={`tv-cinema-title animate-reveal-up line-clamp-3 font-sans text-4xl font-black leading-[1.03] tracking-tight sm:text-6xl ${
              isLight ? 'text-[#1E1410]' : 'text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.22)]'
            }`}
            style={{ animationDelay: '0ms' }}
          >
            {activeItem.nome}
          </h2>

          {activeItem.descricao && (
            <p
              className={`tv-cinema-desc animate-reveal-up mt-4 line-clamp-3 max-w-xl text-base font-medium leading-snug sm:text-xl ${
                isLight ? 'text-[#3F2A22]' : 'text-white/95'
              }`}
              style={{ animationDelay: '175ms' }}
            >
              {activeItem.descricao}
            </p>
          )}

          <div className="tv-cinema-pill-wrap animate-price-pop mt-6 sm:mt-8" style={{ animationDelay: '260ms' }}>
            <div
              className="tv-cinema-pill inline-flex items-start whitespace-nowrap rounded-2xl border-4 px-5 py-2.5 shadow-[0_14px_28px_-10px_rgba(0,0,0,0.45)] sm:px-7 sm:py-3"
              style={{
                backgroundColor: palette.pill,
                color: palette.pillText,
                borderColor: isLight ? 'rgba(30,20,16,0.2)' : '#FFFFFF',
              }}
            >
              <span className="tv-cinema-price-int text-5xl font-black leading-none tracking-tight tabular-nums sm:text-6xl">
                {price.integer}
              </span>
              <span className="ml-1.5 lg:ml-[clamp(6px,0.55vw,18px)] flex flex-col pt-1 leading-none">
                <span className="tv-cinema-price-dec text-lg font-black sm:text-2xl">{price.decimal}</span>
                <span className="tv-cinema-price-cur mt-1 text-xs font-extrabold tracking-widest sm:text-sm">
                  {price.currency}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Prato ou produto na sua totalidade, sem círculo, a flutuar suavemente */}
        <div className="tv-cinema-plate-col relative order-1 flex items-center justify-center">
          {nextItem && (
            onSelectFlatIndex ? (
              <button
                type="button"
                onClick={() => onSelectFlatIndex(nextIndex)}
                title={`A seguir: ${nextItem.nome}`}
                aria-label={`Ver próximo prato: ${nextItem.nome}`}
                className="tv-cinema-next-stage absolute left-2 top-1/2 z-0 hidden -translate-y-[64%] opacity-45 blur-[1.5px] transition duration-500 hover:opacity-85 hover:blur-0 sm:flex sm:items-center sm:justify-center"
              >
                <div
                  key={`next-${nextItem.id}-${safeIndex}`}
                  className="animate-next-plate-in flex h-full w-full items-center justify-center"
                  style={{ animationDelay: '150ms' }}
                >
                  <CinemaFloatingVisual
                    item={nextItem}
                    isCutout={Boolean(nextCutoutUrl)}
                    src={nextCutoutUrl || nextItem.imagem_url}
                    isPlaying={false}
                    isPreview
                  />
                </div>
              </button>
            ) : (
              <div
                aria-hidden="true"
                className="tv-cinema-next-stage pointer-events-none absolute left-2 top-1/2 z-0 hidden -translate-y-[64%] opacity-45 blur-[1.5px] sm:flex sm:items-center sm:justify-center"
              >
                <div
                  key={`next-${nextItem.id}-${safeIndex}`}
                  className="animate-next-plate-in flex h-full w-full items-center justify-center"
                  style={{ animationDelay: '150ms' }}
                >
                  <CinemaFloatingVisual
                    item={nextItem}
                    isCutout={Boolean(nextCutoutUrl)}
                    src={nextCutoutUrl || nextItem.imagem_url}
                    isPlaying={false}
                    isPreview
                  />
                </div>
              </div>
            )
          )}

          <div className={isPlaying ? 'animate-gentle-float relative z-10 flex items-center justify-center' : 'relative z-10 flex items-center justify-center'}>
            <div
              key={`prato-${activeItem.id}-${safeIndex}`}
              className="animate-plate-enter relative flex flex-col items-center justify-center"
              style={{ animationDelay: '70ms' }}
            >
              <div className="tv-cinema-float-stage relative flex items-center justify-center">
                <CinemaFloatingVisual
                  item={activeItem}
                  isCutout={Boolean(activeCutoutUrl)}
                  src={activeCutoutUrl || activeItem.imagem_url}
                  isPlaying={isPlaying}
                />
              </div>

              {/* Sombra suave no chão sob o item a flutuar */}
              <div className="mt-3 h-5 w-[55%] rounded-[50%] bg-black/30 blur-lg" />
            </div>
          </div>
        </div>
      </div>

      {/* Linha inferior: mini QR code opcional (sem textos nem contador) */}
      {showQrBadge && (
        <div className="tv-cinema-bottom relative z-10 flex items-center justify-start px-3 pb-3 pr-24 sm:px-6 sm:pr-36">
          <Link
            to="/lista"
            title="Ver cardápio completo em lista"
            aria-label="Abrir cardápio no telemóvel via QR Code"
            className="tv-footer-qr inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white p-1 shadow-md transition hover:scale-105"
          >
            <QRCodeCanvas
              value={qrListaUrl}
              size={192}
              style={{ width: '100%', height: '100%' }}
              bgColor="#ffffff"
              fgColor="#1b0a09"
              level="M"
            />
          </Link>
        </div>
      )}

      {/* Folhas decorativas com balanço orgânico suave */}
      <div className="tv-cinema-leaves animate-leaf-sway pointer-events-none absolute bottom-0 right-0 z-10 h-24 w-28 sm:h-32 sm:w-36">
        <GreenLeaf className="absolute bottom-[10%] right-[33%] h-[60%] w-[60%]" rotate={-60} />
        <GreenLeaf className="absolute bottom-[26%] right-[6%] h-[50%] w-[50%]" rotate={10} />
        <GreenLeaf className="absolute -bottom-[3%] right-0 h-[44%] w-[44%]" rotate={50} />
      </div>

      {/* Barra de progresso fina e sólida */}
      <SlideProgressBar
        durationSeconds={intervalSeconds}
        isPlaying={isPlaying}
        timerKey={timerKey}
        show={progressBarConfig.show !== false}
        speed={progressBarConfig.speed}
        easing={progressBarConfig.easing}
        containerClassName={`absolute inset-x-0 bottom-0 z-20 h-1.5 ${
          isLight ? 'bg-black/15' : 'bg-black/20'
        }`}
        fillClassName="h-full w-full"
        fillStyle={{ backgroundColor: isLight ? palette.pill : '#FFFFFF' }}
      />
    </section>
  );
}
