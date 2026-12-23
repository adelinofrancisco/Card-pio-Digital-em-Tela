import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { Flame } from 'lucide-react';
import { RESTAURANT_INFO, splitKwanzaParts } from '../../lib/formatters';
import { getCinemaPalette } from '../../lib/tvThemes';
import GreenLeaf from '../GreenLeaf';
import DishPhoto from './DishPhoto';
import SlideProgressBar from './SlideProgressBar';

function analyzeImageBackdrop(imgEl) {
  try {
    const sampleSize = 24;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

    const coords = [
      [1, 1],
      [sampleSize - 2, 1],
      [1, sampleSize - 2],
      [sampleSize - 2, sampleSize - 2],
    ];
    const samples = coords.map(([x, y]) => {
      const idx = (y * sampleSize + x) * 4;
      return [data[idx], data[idx + 1], data[idx + 2]];
    });

    const avg = [0, 1, 2].map((ch) =>
      Math.round(samples.reduce((sum, s) => sum + s[ch], 0) / samples.length)
    );
    const maxDiff = Math.max(
      ...samples.map((s) =>
        Math.max(Math.abs(s[0] - avg[0]), Math.abs(s[1] - avg[1]), Math.abs(s[2] - avg[2]))
      )
    );

    return {
      isUniform: maxDiff <= 30,
      bgColor: `rgb(${avg[0]}, ${avg[1]}, ${avg[2]})`,
    };
  } catch {
    return null;
  }
}

/**
 * Enquadra qualquer foto dentro do círculo branco do Modo Cinema preservando o prato/produto
 * sem cortes em garrafas, copos, cachorros ou hambúrgueres, e preenchendo o círculo com harmonia.
 */
function CinemaPlatePhoto({ item, iconClassName = 'h-[30%] w-[30%]' }) {
  const [meta, setMeta] = useState(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setMeta(null);
    setHasError(false);
  }, [item?.imagem_url]);

  if (!item?.imagem_url || hasError) {
    return (
      <DishPhoto
        src=""
        alt={item?.nome || ''}
        categoria={item?.categoria}
        iconClassName={iconClassName}
      />
    );
  }

  const ratio = meta?.ratio ?? null;
  const isUniform = meta?.isUniform ?? false;
  const isSquare = ratio !== null && ratio >= 0.85 && ratio <= 1.18;
  const needsContain =
    isUniform || (ratio !== null && (ratio < 0.78 || ratio > 1.58));

  let fgClass = 'h-full w-full !object-cover';
  let useBlurredBg = false;
  let containerBg = '#ffffff';

  if (needsContain && ratio !== null) {
    if (isUniform) {
      containerBg = meta.bgColor || '#ffffff';
      if (isSquare) {
        fgClass = 'h-full w-full !object-contain';
      } else if (ratio > 1) {
        fgClass = `${
          ratio > 1.4 ? 'w-[86%] max-h-[82%]' : 'w-[90%] max-h-[88%]'
        } h-auto !object-contain tv-cinema-mask-xy`;
      } else {
        fgClass = `${
          ratio < 0.72 ? 'h-[84%] max-w-[80%]' : 'h-[88%] max-w-[86%]'
        } w-auto !object-contain tv-cinema-mask-xy`;
      }
    } else {
      useBlurredBg = true;
      fgClass =
        ratio > 1
          ? 'w-[86%] max-h-[82%] h-auto !object-contain tv-cinema-mask-y'
          : 'h-[84%] max-w-[82%] w-auto !object-contain tv-cinema-mask-x';
    }
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full"
      style={{ backgroundColor: containerBg }}
    >
      {useBlurredBg && (
        <img
          src={item.imagem_url}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl saturate-125"
        />
      )}
      <img
        src={item.imagem_url}
        alt={item.nome}
        onError={() => setHasError(true)}
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          if (naturalWidth > 0 && naturalHeight > 0) {
            const backdrop = analyzeImageBackdrop(e.currentTarget);
            setMeta({
              ratio: naturalWidth / naturalHeight,
              isUniform: backdrop?.isUniform ?? false,
              bgColor: backdrop?.bgColor ?? '#ffffff',
            });
          }
        }}
        className={`relative z-10 ${fgClass}`}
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
  const palette =
    paletteOverride || getCinemaPalette(isPratoDoDia ? 'Prato do Dia' : activeItem.categoria);
  const isLight = Boolean(palette.isLight);
  const price = splitKwanzaParts(activeItem.preco);

  return (
    <section
      aria-label="Menu em Modo Cinema"
      className="relative flex h-full min-h-0 w-full flex-col overflow-hidden"
    >
      {/* Logotipo oficial no canto superior esquerdo (mesmo cartão do menu QR /lista) */}
      <div className="tv-cinema-logo-pos relative z-20 flex items-center justify-start px-4 pt-3">
        <div className="tv-cinema-logo-badge inline-flex items-center justify-center rounded-xl border border-amber-300/40 bg-[#fbf7f2] px-7 py-2 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.42)]">
          <img
            src="/images/logo-4ef.png"
            alt={`${RESTAURANT_INFO.name} — Comércio e Prestação de Serviços`}
            className="tv-cinema-logo-img h-11 w-auto object-contain sm:h-12"
          />
        </div>
      </div>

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
            className={`tv-cinema-title animate-reveal-up line-clamp-3 font-sans text-2xl font-black leading-[1.06] tracking-tight sm:text-4xl ${
              isLight ? 'text-[#1E1410]' : 'text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.22)]'
            }`}
            style={{ animationDelay: '0ms' }}
          >
            {activeItem.nome}
          </h2>

          {activeItem.descricao && (
            <p
              className={`tv-cinema-desc animate-reveal-up mt-3 line-clamp-3 max-w-xl text-sm font-medium leading-snug sm:text-base ${
                isLight ? 'text-[#3F2A22]' : 'text-white/95'
              }`}
              style={{ animationDelay: '175ms' }}
            >
              {activeItem.descricao}
            </p>
          )}

          <div className="tv-cinema-pill-wrap animate-price-pop mt-5 sm:mt-6" style={{ animationDelay: '260ms' }}>
            <div
              className="tv-cinema-pill inline-flex items-start whitespace-nowrap rounded-2xl border-4 px-5 py-2.5 shadow-[0_14px_28px_-10px_rgba(0,0,0,0.45)] sm:px-6 sm:py-3"
              style={{
                backgroundColor: palette.pill,
                color: palette.pillText,
                borderColor: isLight ? 'rgba(30,20,16,0.2)' : '#FFFFFF',
              }}
            >
              <span className="tv-cinema-price-int text-4xl font-black leading-none tracking-tight tabular-nums sm:text-5xl">
                {price.integer}
              </span>
              <span className="ml-1.5 lg:ml-[clamp(6px,0.55vw,18px)] flex flex-col pt-1 leading-none">
                <span className="tv-cinema-price-dec text-base font-black sm:text-xl">{price.decimal}</span>
                <span className="tv-cinema-price-cur mt-1 text-xs font-extrabold tracking-widest sm:text-sm">
                  {price.currency}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Prato em grande destaque com entrada fluida + flutuação leve */}
        <div className="tv-cinema-plate-col relative order-1 flex items-center justify-center">
          {nextItem && (
            onSelectFlatIndex ? (
              <button
                type="button"
                onClick={() => onSelectFlatIndex(nextIndex)}
                title={`A seguir: ${nextItem.nome}`}
                aria-label={`Ver próximo prato: ${nextItem.nome}`}
                className="absolute left-2 top-1/2 z-0 hidden aspect-square w-[min(21vw,33vh)] -translate-y-[66%] opacity-60 blur-[1.5px] transition duration-500 hover:opacity-95 hover:blur-0 sm:block"
              >
                <div
                  key={`next-${nextItem.id}-${safeIndex}`}
                  className="tv-cinema-next-ring animate-next-plate-in h-full w-full overflow-hidden rounded-full border-[6px] border-white/75"
                  style={{ animationDelay: '150ms' }}
                >
                  <CinemaPlatePhoto item={nextItem} iconClassName="h-[34%] w-[34%]" />
                </div>
              </button>
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-2 top-1/2 z-0 hidden aspect-square w-[min(21vw,33vh)] -translate-y-[66%] opacity-60 blur-[1.5px] sm:block"
              >
                <div
                  key={`next-${nextItem.id}-${safeIndex}`}
                  className="tv-cinema-next-ring animate-next-plate-in h-full w-full overflow-hidden rounded-full border-[6px] border-white/75"
                  style={{ animationDelay: '150ms' }}
                >
                  <CinemaPlatePhoto item={nextItem} iconClassName="h-[34%] w-[34%]" />
                </div>
              </div>
            )
          )}

          <div className={isPlaying ? 'animate-gentle-float relative z-10' : 'relative z-10'}>
            <div
              key={`prato-${activeItem.id}-${safeIndex}`}
              className="animate-plate-enter relative"
              style={{ animationDelay: '70ms' }}
            >
              {/* Sombra suave sob o prato */}
              <div className="absolute inset-x-[12%] -bottom-4 h-8 rounded-[50%] bg-black/30 blur-lg" />

              <div className="tv-cinema-plate-ring relative aspect-square w-[min(82vw,50vh)] overflow-hidden rounded-full border-[10px] border-white bg-white shadow-[0_28px_56px_-18px_rgba(0,0,0,0.5)]">
                <CinemaPlatePhoto item={activeItem} iconClassName="h-[30%] w-[30%]" />
              </div>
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
