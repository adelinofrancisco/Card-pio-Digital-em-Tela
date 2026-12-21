import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { RESTAURANT_INFO } from '../../lib/formatters';
import SlideProgressBar from './SlideProgressBar';

/**
 * Ecrã de anúncio personalizado em tela cheia para as TVs (foto local/URL e mensagem),
 * usado como alternativa configurável ao poste padrão de Natal no fim da rotação.
 */
export default function CarouselAnnouncementSlide({
  announcement,
  durationSeconds = 10,
  isPlaying = true,
  timerKey,
  showQrBadge = true,
  qrListaUrl = '',
  progressBarConfig = {},
}) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [announcement?.imageUrl, announcement?.id]);

  if (!announcement) return null;

  const hasImage = Boolean(announcement.imageUrl) && !imageFailed;
  const hasTitle = Boolean(announcement.title);
  const hasMessage = Boolean(announcement.message);
  const hasCopy = hasTitle || hasMessage || Boolean(announcement.tag) || Boolean(announcement.footerNote);
  const imageOnly = hasImage && !hasTitle && !hasMessage;

  return (
    <section
      aria-label={announcement.title || 'Anúncio 4E&F, Lda'}
      className="animate-festive-in relative flex h-full min-h-0 w-full flex-col justify-between overflow-hidden bg-[#160b0a] text-white"
    >
      {/* Fundo atmosférico derivado da própria foto ou gradiente quente */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {hasImage ? (
          <>
            <img
              src={announcement.imageUrl}
              alt=""
              onError={() => setImageFailed(true)}
              className={`h-full w-full scale-110 object-cover opacity-35 blur-3xl ${
                isPlaying ? 'animate-ken-burns' : ''
              }`}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 25% 35%, rgba(245, 158, 11, 0.16) 0%, rgba(16, 8, 7, 0.78) 65%, rgba(10, 5, 4, 0.92) 100%)',
              }}
            />
          </>
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 20% 25%, rgba(229, 56, 59, 0.24) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(245, 158, 11, 0.22) 0%, transparent 48%), linear-gradient(135deg, #1b0d0b 0%, #111814 55%, #190d0a 100%)',
            }}
          />
        )}
      </div>

      {/* Conteúdo Principal do Anúncio */}
      <div
        key={timerKey}
        className="relative z-10 flex flex-1 min-h-0 items-center justify-center px-6 py-6 sm:px-12 sm:py-8"
      >
        {imageOnly ? (
          <div className="flex h-full w-full items-center justify-center">
            <img
              src={announcement.imageUrl}
              alt={announcement.tag || 'Anúncio'}
              onError={() => setImageFailed(true)}
              className="max-h-[86vh] max-w-[92vw] rounded-3xl border border-white/15 bg-black/30 object-contain shadow-2xl"
            />
          </div>
        ) : hasImage ? (
          <div className="mx-auto grid w-full max-w-7xl items-center gap-6 lg:grid-cols-12 lg:gap-10">
            <div className="flex items-center justify-center lg:col-span-6">
              <div className="relative flex max-h-[76vh] w-full items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-black/35 p-2 shadow-2xl backdrop-blur-sm">
                <img
                  src={announcement.imageUrl}
                  alt={announcement.title || 'Anúncio'}
                  onError={() => setImageFailed(true)}
                  className="max-h-[72vh] w-full rounded-2xl object-contain"
                />
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-6">
              {announcement.tag && (
                <div className="mb-3">
                  <span className="inline-flex items-center rounded-full border border-amber-300/40 bg-amber-400 px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em] text-stone-950 shadow-lg sm:text-sm">
                    {announcement.tag}
                  </span>
                </div>
              )}

              {hasTitle && (
                <h2
                  className="font-extrabold tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]"
                  style={{
                    fontSize: 'clamp(1.9rem, 3.4vw, 4.1rem)',
                    lineHeight: 1.08,
                  }}
                >
                  {announcement.title}
                </h2>
              )}

              <div className="mt-4 h-[3px] w-28 rounded-full bg-gradient-to-r from-amber-400 to-amber-200/30" />

              {hasMessage && (
                <p
                  className="mt-5 whitespace-pre-line font-medium leading-relaxed text-stone-100 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
                  style={{ fontSize: 'clamp(1.05rem, 1.55vw, 1.95rem)' }}
                >
                  {announcement.message}
                </p>
              )}

              {(hasCopy || (showQrBadge && qrListaUrl)) && (
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                  <div>
                    <p className="font-serif-display text-xl font-semibold italic text-amber-300 sm:text-2xl">
                      {RESTAURANT_INFO.shortName}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-stone-300">
                      {announcement.footerNote || `Todos os dias · ${RESTAURANT_INFO.hours}`}
                    </p>
                  </div>

                  {showQrBadge && qrListaUrl && (
                    <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white p-2 shadow-xl">
                      <QRCodeSVG value={qrListaUrl} size={64} bgColor="#FFFFFF" fgColor="#111111" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center">
            {announcement.tag && (
              <span className="mb-4 inline-flex items-center rounded-full border border-amber-300/40 bg-amber-400 px-5 py-1.5 text-xs font-black uppercase tracking-[0.22em] text-stone-950 shadow-lg sm:text-sm">
                {announcement.tag}
              </span>
            )}

            {hasTitle && (
              <h2
                className="font-extrabold tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
                style={{
                  fontSize: 'clamp(2.3rem, 4.4vw, 5rem)',
                  lineHeight: 1.08,
                }}
              >
                {announcement.title}
              </h2>
            )}

            <div className="mt-5 h-[3px] w-36 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

            {hasMessage && (
              <p
                className="mt-6 max-w-3xl whitespace-pre-line font-medium leading-relaxed text-stone-100"
                style={{ fontSize: 'clamp(1.2rem, 1.9vw, 2.3rem)' }}
              >
                {announcement.message}
              </p>
            )}

            <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
              <div>
                <p className="font-serif-display text-2xl font-semibold italic text-amber-300 sm:text-3xl">
                  {RESTAURANT_INFO.shortName}
                </p>
                <p className="mt-1 text-sm font-medium text-stone-300 sm:text-base">
                  {announcement.footerNote || `Todos os dias · ${RESTAURANT_INFO.hours}`}
                </p>
              </div>
              {showQrBadge && qrListaUrl && (
                <div className="rounded-2xl border border-white/15 bg-white p-2 shadow-xl">
                  <QRCodeSVG value={qrListaUrl} size={72} bgColor="#FFFFFF" fgColor="#111111" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Barra fina de progresso na base */}
      <SlideProgressBar
        durationSeconds={durationSeconds}
        isPlaying={isPlaying}
        timerKey={timerKey}
        show={progressBarConfig.show !== false}
        speed={progressBarConfig.speed}
        easing={progressBarConfig.easing}
        containerClassName="relative z-20 h-1.5 w-full shrink-0 overflow-hidden bg-black/40"
        fillClassName="h-full w-full bg-amber-400"
      />
    </section>
  );
}
