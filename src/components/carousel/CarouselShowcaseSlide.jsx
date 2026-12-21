import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { Flame } from 'lucide-react';
import { getCategoryAccent } from '../../lib/tvThemes';
import GreenLeaf from '../GreenLeaf';
import DishPhoto from './DishPhoto';
import PriceDisplay from './PriceDisplay';
import SlideProgressBar from './SlideProgressBar';

function ShowcaseQrLink({ qrListaUrl, className = '' }) {
  return (
    <Link
      to="/lista"
      title="Ver cardápio completo em lista"
      aria-label="Abrir cardápio no telemóvel via QR Code"
      className={`tv-showcase-qr inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-white p-1.5 shadow-lg transition hover:scale-105 ${className}`}
    >
      <QRCodeCanvas
        value={qrListaUrl}
        size={280}
        style={{ width: '100%', height: '100%' }}
        bgColor="#ffffff"
        fgColor="#1b0a09"
        level="M"
      />
    </Link>
  );
}

function getThemePillStyle(theme, active) {
  if (!theme?.flat || !theme?.palette) return undefined;
  return active
    ? { backgroundColor: theme.palette.sticker, color: theme.palette.stickerText }
    : { backgroundColor: theme.palette.pill, color: theme.palette.pillText };
}

export default function CarouselShowcaseSlide({
  slide,
  activeItemIndex,
  onSelectItem,
  theme,
  intervalSeconds,
  isPlaying,
  timerKey,
  showQrBadge = false,
  qrListaUrl = '/lista',
  progressBarConfig = {},
}) {
  const accent = getCategoryAccent(slide.category);
  const safeIndex = Math.min(activeItemIndex, Math.max(0, slide.items.length - 1));
  const activeItem = slide.items[safeIndex] || slide.items[0];

  if (!activeItem) return null;

  // Layout celebratório dedicado ao Prato do Dia (entrada coreografada)
  if (slide.type === 'prato-do-dia') {
    return (
      <section
        key={slide.id}
        aria-label="Prato do Dia em Destaque"
        className={`tv-panel tv-hero-panel relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[28px] border p-5 sm:p-8 ${theme.panelBg}`}
      >
        <div className="tv-hero-grid relative grid flex-1 items-center gap-6">
          {/* Foto hero em prato de porcelana luminoso */}
          <div className="tv-col-5 flex items-center justify-center">
            <div className={isPlaying ? 'animate-gentle-float relative' : 'relative'}>
              <div className="animate-plate-enter relative" style={{ animationDelay: '60ms' }}>
                <div className="tv-hero-plate ceramic-plate-rim relative h-56 w-56 rounded-full p-2.5 sm:h-72 sm:w-72">
                  <div className="h-full w-full overflow-hidden rounded-full bg-stone-900">
                    <DishPhoto
                      src={activeItem.imagem_url}
                      alt={activeItem.nome}
                      categoria={activeItem.categoria}
                      animate={isPlaying}
                      iconClassName="h-[42%] w-[42%]"
                    />
                  </div>
                </div>

                {/* Selo sólido Prato do Dia */}
                <div
                  className="tv-hero-badge animate-price-pop absolute -left-2 top-3 inline-flex items-center gap-2 rounded-full bg-[#E5383B] px-4 py-2 text-xs font-black uppercase tracking-widest text-white shadow-xl ring-2 ring-amber-300 sm:text-sm"
                  style={{ animationDelay: '220ms' }}
                >
                  <Flame className="tv-hero-badge-icon h-4 w-4 fill-amber-200 text-amber-100" />
                  <span>Prato do Dia</span>
                </div>

                <div className="animate-leaf-sway absolute -bottom-2 right-2">
                  <GreenLeaf className="tv-hero-leaf h-10 w-10 sm:h-12 sm:w-12" rotate={-20} />
                </div>
              </div>
            </div>
          </div>

          {/* Detalhes e Preço Hero com cascata suave */}
          <div className="tv-col-7 tv-hero-text-col flex flex-col justify-center text-center">
            <h2
              className={`tv-hero-title animate-reveal-up line-clamp-2 font-sans text-3xl font-black leading-[1.08] tracking-tight sm:text-5xl ${theme.textPrimary}`}
              style={{ animationDelay: '40ms' }}
            >
              {activeItem.nome}
            </h2>

            {activeItem.descricao && (
              <p
                className={`tv-hero-desc animate-reveal-up mt-4 line-clamp-4 max-w-2xl text-sm leading-relaxed sm:text-lg ${theme.textSecondary}`}
                style={{ animationDelay: '130ms' }}
              >
                {activeItem.descricao}
              </p>
            )}

            <div className="tv-hero-pill-row mt-6 flex flex-wrap items-center justify-center gap-4">
              <div
                className={`tv-hero-pill animate-price-pop inline-flex flex-col whitespace-nowrap rounded-2xl border px-6 py-3.5 ${theme.pricePillActive}`}
                style={{ animationDelay: '220ms', ...(getThemePillStyle(theme, true) || {}) }}
              >
                <span className="tv-hero-kicker text-[10px] font-extrabold uppercase tracking-[0.22em] opacity-80">
                  Preço Especial de Hoje
                </span>
                <PriceDisplay value={activeItem.preco} size="hero" className="mt-0.5" />
              </div>

              {showQrBadge && (
                <ShowcaseQrLink
                  qrListaUrl={qrListaUrl}
                  className="animate-price-pop"
                />
              )}
            </div>
          </div>
        </div>

        {/* Barra de progresso sólida do slide */}
        <SlideProgressBar
          durationSeconds={intervalSeconds}
          isPlaying={isPlaying}
          timerKey={timerKey}
          show={progressBarConfig.show !== false}
          speed={progressBarConfig.speed}
          easing={progressBarConfig.easing}
          containerClassName={`relative mt-5 h-1.5 w-full overflow-hidden rounded-full ${
            theme.isLight ? 'bg-black/15' : 'bg-white/15'
          }`}
          fillClassName={`h-full w-full rounded-full ${theme.flat ? '' : accent.barBg}`}
          fillStyle={
            theme.flat && theme.palette ? { backgroundColor: theme.palette.pill } : {}
          }
        />
      </section>
    );
  }

  // Layout Vitrine Dupla: Destaque à esquerda + Lista da Categoria à direita
  return (
    <section
      aria-label={`Categoria ${slide.title}`}
      className="tv-showcase-grid grid h-full min-h-0 w-full gap-4 lg:grid-cols-12"
    >
      {/* COLUNA ESQUERDA: Produto em Destaque com Foto Grande e Preço */}
      <div
        className={`tv-panel tv-col-5 relative flex min-h-0 flex-col overflow-hidden rounded-[28px] border ${theme.panelBg}`}
      >
        <div
          key={`${activeItem.id}-${safeIndex}`}
          className="flex flex-1 flex-col min-h-0"
        >
          {/* Foto nítida e enquadrada com entrada suave */}
          <div
            className="tv-showcase-photo-pad animate-spotlight-in relative h-56 w-full shrink-0 p-3 pb-0 sm:h-64 lg:h-[52%]"
            style={{ animationDelay: '0ms' }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/15 shadow-md">
              <DishPhoto
                src={activeItem.imagem_url}
                alt={activeItem.nome}
                categoria={activeItem.categoria}
                animate={isPlaying}
                iconClassName="h-[34%] w-[34%]"
              />

              {/* Selo Prato do Dia sobre a foto */}
              {activeItem.prato_do_dia && (
                <div className="absolute right-3 top-3 lg:right-[clamp(12px,1vw,28px)] lg:top-[clamp(12px,1.2vh,28px)] flex items-center justify-end">
                  <span className="tv-pill-sm inline-flex items-center gap-1 rounded-full bg-[#E5383B] px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white shadow-lg ring-2 ring-amber-300">
                    <Flame className="tv-grid-badge-icon h-3.5 w-3.5 fill-amber-200 text-amber-100" />
                    <span>Prato do Dia</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Informações do Produto em Destaque em cascata */}
          <div className="tv-showcase-info flex flex-1 flex-col justify-between p-5">
            <div>
              <h2
                className={`tv-showcase-title animate-reveal-up line-clamp-2 font-sans text-2xl font-black leading-tight tracking-tight sm:text-3xl ${theme.textPrimary}`}
                style={{ animationDelay: '140ms' }}
              >
                {activeItem.nome}
              </h2>

              {activeItem.descricao && (
                <p
                  className={`tv-showcase-desc animate-reveal-up mt-2 line-clamp-2 text-sm leading-relaxed sm:text-base lg:line-clamp-3 ${theme.textSecondary}`}
                  style={{ animationDelay: '200ms' }}
                >
                  {activeItem.descricao}
                </p>
              )}
            </div>

            <div className="mt-2 pt-1">
              <div className="flex items-end justify-between gap-3">
                <div
                  className={`tv-hero-pill animate-price-pop inline-flex shrink-0 flex-col whitespace-nowrap rounded-2xl border px-4 py-2.5 sm:px-5 sm:py-3 ${theme.pricePillActive}`}
                  style={{ animationDelay: '260ms', ...(getThemePillStyle(theme, true) || {}) }}
                >
                  <span className="tv-hero-kicker text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-80">
                    Preço
                  </span>
                  <PriceDisplay value={activeItem.preco} size="lg" />
                </div>

                {showQrBadge && <ShowcaseQrLink qrListaUrl={qrListaUrl} />}
              </div>

              {/* Barra de progresso sólida para o próximo item */}
              <SlideProgressBar
                durationSeconds={intervalSeconds}
                isPlaying={isPlaying}
                timerKey={timerKey}
                show={progressBarConfig.show !== false}
                speed={progressBarConfig.speed}
                easing={progressBarConfig.easing}
                containerClassName={`mt-2.5 h-1.5 w-full overflow-hidden rounded-full ${
                  theme.isLight ? 'bg-black/15' : 'bg-black/20'
                }`}
                fillClassName={`h-full w-full rounded-full ${theme.flat ? '' : accent.barBg}`}
                fillStyle={
                  theme.flat && theme.palette ? { backgroundColor: theme.palette.pill } : {}
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* COLUNA DIREITA: Lista/Grelha de Produtos da Categoria com efeito cascata */}
      <div
        key={slide.id}
        className={`tv-panel tv-col-7 tv-showcase-list-panel relative flex min-h-0 flex-col overflow-hidden rounded-[28px] border p-4 sm:p-6 ${theme.panelBg}`}
      >
        {/* Cabeçalho da Categoria */}
        <div
          className="tv-showcase-header animate-reveal-up relative mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-current/10 pb-2.5"
          style={{ animationDelay: '0ms' }}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className={`tv-category-pill inline-flex items-center rounded-full px-4 py-1.5 text-sm font-extrabold uppercase tracking-wider shadow-sm sm:text-base ${
                  theme.flat ? '' : accent.pillBg
                }`}
                style={
                  theme.flat && theme.palette
                    ? { backgroundColor: theme.palette.pill, color: theme.palette.pillText }
                    : undefined
                }
              >
                {slide.title}
              </span>
            </div>
            <p className={`tv-showcase-subtitle mt-1.5 font-serif-display text-xl font-bold italic sm:text-2xl ${theme.textSecondary}`}>
              {slide.subtitle}
            </p>
          </div>

          {onSelectItem && (
            <div className={`tv-showcase-meta text-right text-xs font-semibold ${theme.textMuted}`}>
              <span className="hidden sm:inline">Toque num prato para destacar</span>
            </div>
          )}
        </div>

        {/* Cartões dos Produtos e Preços em cascata */}
        <div className="tv-showcase-list relative flex flex-1 flex-col justify-between gap-2.5 min-h-0 sm:gap-3">
          {slide.items.map((item, idx) => {
            const isSelected = idx === safeIndex;
            const rowClasses = `tv-showcase-row group flex flex-1 items-center gap-3.5 rounded-2xl border p-2.5 text-left transition-all duration-300 sm:gap-4 sm:p-3 ${
              isSelected
                ? `${theme.cardActiveBg} scale-[1.01]`
                : `${theme.cardBg}${onSelectItem ? ' hover:scale-[1.005]' : ''}`
            }`;
            const rowContent = (
              <>
                {/* Miniatura apetitosa */}
                <div className="tv-showcase-thumb relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-amber-300/30 bg-stone-900 shadow-md">
                  <DishPhoto
                    src={item.imagem_url}
                    alt={item.nome}
                    categoria={item.categoria}
                    iconClassName="h-[46%] w-[46%]"
                  />
                  {item.prato_do_dia && (
                    <span
                      title="Prato do Dia"
                      className="absolute left-1 top-1 flex h-5 w-5 lg:h-[clamp(20px,1.4vw,38px)] lg:w-[clamp(20px,1.4vw,38px)] items-center justify-center rounded-full bg-[#E5383B] text-white shadow"
                    >
                      <Flame className="h-[60%] w-[60%] fill-amber-200" />
                    </span>
                  )}
                </div>

                {/* Nome e Descrição */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`tv-showcase-row-title truncate font-sans text-base font-extrabold tracking-tight sm:text-xl ${theme.textPrimary}`}
                    >
                      {item.nome}
                    </h3>
                  </div>

                  {item.descricao && (
                    <p
                      className={`tv-showcase-row-desc mt-1 line-clamp-2 text-xs leading-snug sm:text-sm ${theme.textSecondary}`}
                    >
                      {item.descricao}
                    </p>
                  )}
                </div>

                {/* Preço bem visível à distância */}
                <div
                  className={`tv-showcase-price-box shrink-0 whitespace-nowrap rounded-xl border px-3 py-2 text-right transition-all sm:px-4 sm:py-2.5 ${
                    isSelected ? theme.pricePillActive : theme.pricePill
                  }`}
                  style={getThemePillStyle(theme, isSelected)}
                >
                  <PriceDisplay value={item.preco} size="md" />
                </div>
              </>
            );

            return (
              <div
                key={item.id}
                className="animate-card-cascade flex flex-1 min-h-0"
                style={{ animationDelay: `${80 + idx * 75}ms` }}
              >
                {onSelectItem ? (
                  <button
                    type="button"
                    onClick={() => onSelectItem(idx)}
                    className={rowClasses}
                  >
                    {rowContent}
                  </button>
                ) : (
                  <div className={rowClasses}>{rowContent}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
