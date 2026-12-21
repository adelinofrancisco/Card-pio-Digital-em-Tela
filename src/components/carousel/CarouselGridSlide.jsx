import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import DishPhoto from './DishPhoto';
import PriceDisplay from './PriceDisplay';
import SlideProgressBar from './SlideProgressBar';

/**
 * Gera uma ordem orgânica por fila: dentro de cada linha mantém o fluxo livre
 * da coluna esquerda → centro → direita para nenhum cartão cruzar por cima de outro,
 * variando aleatoriamente a ordem entre linhas e cartões.
 */
export function createShuffledRanks(count) {
  const rowJitter = [0, 1, 2];
  for (let i = rowJitter.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rowJitter[i], rowJitter[j]] = [rowJitter[j], rowJitter[i]];
  }

  return Array.from({ length: count }, (_, idx) => {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    return col * 2.2 + (rowJitter[row % 3] ?? row) * 0.85;
  });
}

function GridPageSheet({ slide, theme, mode, orderRanks, isInitialMount }) {
  if (!slide) return null;

  const isExiting = mode === 'exit';

  return (
    <div className="tv-grid-layout grid h-full min-h-0 w-full flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-3">
      {slide.items.map((item, idx) => {
        const isPratoDoDia = Boolean(item.prato_do_dia);
        const rank = orderRanks[idx] ?? idx;

        const colClass = `magic-col-${idx % 3}`;
        const cardDelay = isExiting
          ? Math.round(rank * 16)
          : (isInitialMount ? 30 : 480) + Math.round(rank * 44);

        return (
          <article
            key={`${mode}-${item.id}`}
            style={{ animationDelay: `${cardDelay}ms` }}
            className={`${colClass} ${
              isExiting ? 'animate-magic-card-out' : 'animate-magic-card-in'
            } tv-grid-card flex min-h-0 items-center gap-4 rounded-[26px] border-2 px-4 py-3 shadow-lg sm:px-5 sm:py-4 ${
              isPratoDoDia ? theme.cardActiveBg : theme.cardBg
            }`}
          >
            {/* Foto grande circular com moldura branca */}
            <div
              style={isInitialMount && !isExiting ? { animationDelay: `${cardDelay + 120}ms` } : undefined}
              className={`${
                isInitialMount && !isExiting ? 'animate-magic-photo' : ''
              } tv-grid-photo relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-[4px] border-white bg-stone-900 shadow-xl sm:h-28 sm:w-28`}
            >
              <DishPhoto
                src={item.imagem_url}
                alt={item.nome}
                categoria={item.categoria}
                iconClassName="h-[46%] w-[46%]"
              />
            </div>

            {/* Nome grande e Preço bem visível à distância (destaque para Prato do Dia; sem categoria/descrição) */}
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              {isPratoDoDia && (
                <div
                  style={isInitialMount && !isExiting ? { animationDelay: `${cardDelay + 90}ms` } : undefined}
                  className={`${isInitialMount && !isExiting ? 'animate-reveal-up' : ''} flex items-center gap-2`}
                >
                  <span
                    className={`tv-grid-badge inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-black uppercase tracking-wider shadow-sm ${
                      theme.flat ? '' : 'bg-[#E5383B] text-white'
                    }`}
                    style={
                      theme.flat && theme.palette
                        ? { backgroundColor: theme.palette.sticker, color: theme.palette.stickerText }
                        : undefined
                    }
                  >
                    <Flame className="tv-grid-badge-icon h-3.5 w-3.5 fill-current" />
                    <span>Prato do Dia</span>
                  </span>
                </div>
              )}

              <h3
                style={isInitialMount && !isExiting ? { animationDelay: `${cardDelay + 120}ms` } : undefined}
                className={`${
                  isInitialMount && !isExiting ? 'animate-reveal-up' : ''
                } ${isPratoDoDia ? 'mt-1.5 ' : ''}tv-grid-title line-clamp-2 font-sans text-xl font-black leading-[1.08] tracking-tight sm:text-2xl ${
                  theme.textPrimary
                }`}
              >
                {item.nome}
              </h3>

              <div
                style={isInitialMount && !isExiting ? { animationDelay: `${cardDelay + 170}ms` } : undefined}
                className={`${isInitialMount && !isExiting ? 'animate-price-pop' : ''} tv-grid-price-wrap mt-2.5`}
              >
                <span
                  className={`tv-grid-price-pill inline-flex max-w-full items-center whitespace-nowrap rounded-2xl border-[3px] px-4 py-1.5 shadow-lg ${
                    isPratoDoDia ? theme.pricePillActive : theme.pricePill
                  }`}
                  style={
                    theme.flat && theme.palette
                      ? isPratoDoDia
                        ? { backgroundColor: theme.palette.sticker, color: theme.palette.stickerText }
                        : { backgroundColor: theme.palette.pill, color: theme.palette.pillText }
                      : undefined
                  }
                >
                  <PriceDisplay value={item.preco} size="grid" />
                </span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/**
 * Modo Grelha 3×3: ecrã limpo sem barras internas, cartões grandes legíveis à distância
 * e entrada/saída suave em cascata aleatória cartão a cartão.
 */
export default function CarouselGridSlide({
  slides,
  slideIndex,
  theme,
  pageSeconds,
  isPlaying,
  timerKey,
  progressBarConfig = {},
}) {
  const safeIndex = slides.length > 0 ? Math.min(slideIndex, slides.length - 1) : 0;
  const activeCount = slides[safeIndex]?.items?.length || 9;

  const [transition, setTransition] = useState(() => ({
    active: safeIndex,
    prev: null,
    animId: 0,
    enterOrder: createShuffledRanks(activeCount),
    exitOrder: [],
  }));

  useEffect(() => {
    setTransition((curr) => {
      if (curr.active === safeIndex) return curr;
      const nextCount = slides[safeIndex]?.items?.length || 9;
      const prevCount = slides[curr.active]?.items?.length || 9;

      return {
        active: safeIndex,
        prev: curr.active,
        animId: curr.animId + 1,
        enterOrder: createShuffledRanks(nextCount),
        exitOrder: createShuffledRanks(prevCount),
      };
    });
  }, [safeIndex, slides]);

  useEffect(() => {
    if (transition.prev === null) return undefined;
    const timeout = setTimeout(() => {
      setTransition((curr) => ({ ...curr, prev: null }));
    }, 520);
    return () => clearTimeout(timeout);
  }, [transition.animId, transition.prev]);

  if (!slides || slides.length === 0) return null;

  const activeSlide = slides[transition.active] || slides[0];
  const exitingSlide =
    transition.prev !== null && transition.prev !== transition.active
      ? slides[transition.prev]
      : null;

  return (
    <section
      aria-label="Painel Grelha 3 linhas por 3 colunas"
      className="tv-grid-section relative flex h-full min-h-0 w-full flex-col gap-2.5"
    >
      {/* Palco livre estendido até as bordas laterais para os cartões surgirem da parede direita */}
      <div className="tv-grid-stage-outer relative -mx-3 flex-1 min-h-0 overflow-x-clip px-3 sm:-mx-5 sm:px-5">
        {exitingSlide && (
          <div
            key={`grid-exit-${transition.animId}`}
            className="tv-grid-sheet-exit pointer-events-none hidden flex-col px-3 sm:px-5"
          >
            <GridPageSheet
              slide={exitingSlide}
              theme={theme}
              mode="exit"
              orderRanks={transition.exitOrder}
              isInitialMount={false}
            />
          </div>
        )}

        <div
          key={`grid-enter-${transition.animId}`}
          className="tv-grid-sheet-enter flex h-full min-h-0 flex-col"
        >
          <GridPageSheet
            slide={activeSlide}
            theme={theme}
            mode="enter"
            orderRanks={transition.enterOrder}
            isInitialMount={transition.animId === 0}
          />
        </div>
      </div>

      {/* Barra fina de progresso na base */}
      <SlideProgressBar
        durationSeconds={pageSeconds}
        isPlaying={isPlaying}
        timerKey={timerKey}
        show={progressBarConfig.show !== false}
        speed={progressBarConfig.speed}
        easing={progressBarConfig.easing}
        containerClassName={`h-1.5 w-full shrink-0 overflow-hidden rounded-full ${
          theme.isLight ? 'bg-black/15' : 'bg-black/25'
        }`}
        fillClassName={`h-full w-full rounded-full ${
          theme.flat ? (theme.isLight ? '' : 'bg-white') : 'bg-[#FBBF24]'
        }`}
        fillStyle={
          theme.flat && theme.isLight && theme.palette
            ? { backgroundColor: theme.palette.pill }
            : {}
        }
      />
    </section>
  );
}
