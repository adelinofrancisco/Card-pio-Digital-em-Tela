import { normalizeFestiveText } from '../../lib/tvThemes';
import SlideProgressBar from './SlideProgressBar';

function renderHighlightedPhrase(text, phrase, className) {
  if (!text) return null;
  if (!phrase || !text.includes(phrase)) return text;
  const idx = text.indexOf(phrase);
  return (
    <>
      {text.slice(0, idx)}
      <span className={className}>{phrase}</span>
      {text.slice(idx + phrase.length)}
    </>
  );
}

const SNOWFLAKES = [
  { left: '4%', size: 5, dur: '10.5s', delay: '-2s', drift: '20px', opacity: 0.48 },
  { left: '11%', size: 4, dur: '9.2s', delay: '-5.4s', drift: '-16px', opacity: 0.42 },
  { left: '18%', size: 6, dur: '11.8s', delay: '-1.1s', drift: '26px', opacity: 0.46 },
  { left: '26%', size: 4, dur: '8.9s', delay: '-4.2s', drift: '-18px', opacity: 0.52 },
  { left: '34%', size: 6, dur: '12.4s', delay: '-7.6s', drift: '22px', opacity: 0.44 },
  { left: '43%', size: 4, dur: '9.6s', delay: '-3.1s', drift: '-14px', opacity: 0.48 },
  { left: '52%', size: 7, dur: '11s', delay: '-6.2s', drift: '24px', opacity: 0.46 },
  { left: '61%', size: 5, dur: '12s', delay: '-2.7s', drift: '-22px', opacity: 0.44 },
  { left: '70%', size: 6, dur: '9.8s', delay: '-4.9s', drift: '18px', opacity: 0.5 },
  { left: '79%', size: 4, dur: '12.6s', delay: '-8.3s', drift: '-16px', opacity: 0.42 },
  { left: '88%', size: 6, dur: '10.3s', delay: '-0.9s', drift: '24px', opacity: 0.48 },
  { left: '95%', size: 4, dur: '9.1s', delay: '-3.8s', drift: '-14px', opacity: 0.5 },
];

// Luzes quentes ambientais (bokeh e pontos luminosos no fundo e balcão que acendem e apagam)
const AMBIENT_TWINKLE_LIGHTS = [
  { left: '7%', top: '12%', size: 32, mode: 'blink', dur: '2.9s', delay: '-0.2s', tint: 'warm', max: 0.72, flare: false },
  { left: '15%', top: '8%', size: 22, mode: 'pulse', dur: '3.4s', delay: '-1.8s', tint: 'gold', max: 0.65, flare: false },
  { left: '27%', top: '14%', size: 28, mode: 'blink', dur: '2.6s', delay: '-1.3s', tint: 'gold', max: 0.7, flare: false },
  { left: '38%', top: '10%', size: 24, mode: 'flicker', dur: '3.5s', delay: '-0.7s', tint: 'amber', max: 0.68, flare: false },
  { left: '49%', top: '19%', size: 26, mode: 'blink', dur: '3.1s', delay: '-2.1s', tint: 'warm', max: 0.74, flare: false },
  { left: '41%', top: '44%', size: 26, mode: 'pulse', dur: '2.8s', delay: '-1.0s', tint: 'amber', max: 0.85, flare: false },
  { left: '46%', top: '43%', size: 30, mode: 'blink', dur: '2.4s', delay: '-1.6s', tint: 'gold', max: 0.92, flare: true },
  { left: '51%', top: '48%', size: 28, mode: 'flicker', dur: '3.2s', delay: '-0.5s', tint: 'warm', max: 0.88, flare: false },
  { left: '8%', top: '88%', size: 34, mode: 'pulse', dur: '3.9s', delay: '-2.4s', tint: 'amber', max: 0.58, flare: false },
  { left: '34%', top: '89%', size: 26, mode: 'blink', dur: '3.0s', delay: '-1.1s', tint: 'gold', max: 0.62, flare: false },
];

// Luzes da árvore de Natal e grinaldas que acendem forte com brilho estrelado e apagam por completo
const TREE_FAIRY_LIGHTS = [
  { left: '75%', top: '8%', size: 34, mode: 'blink', dur: '2.3s', delay: '-0.3s', tint: 'gold', flare: true },
  { left: '82%', top: '12%', size: 28, mode: 'flicker', dur: '3.1s', delay: '-1.7s', tint: 'warm', flare: false },
  { left: '69%', top: '17%', size: 30, mode: 'pulse', dur: '2.6s', delay: '-2.1s', tint: 'gold', flare: true },
  { left: '77%', top: '21%', size: 36, mode: 'blink', dur: '2.9s', delay: '-0.9s', tint: 'amber', flare: true },
  { left: '87%', top: '20%', size: 28, mode: 'flicker', dur: '2.4s', delay: '-1.4s', tint: 'warm', flare: false },
  { left: '65%', top: '28%', size: 34, mode: 'blink', dur: '2.7s', delay: '-2.3s', tint: 'gold', flare: true },
  { left: '72%', top: '30%', size: 28, mode: 'pulse', dur: '3.2s', delay: '-0.6s', tint: 'warm', flare: false },
  { left: '80%', top: '33%', size: 36, mode: 'flicker', dur: '3.4s', delay: '-1.9s', tint: 'amber', flare: true },
  { left: '89%', top: '31%', size: 30, mode: 'blink', dur: '2.5s', delay: '-2.2s', tint: 'gold', flare: false },
  { left: '62%', top: '40%', size: 34, mode: 'flicker', dur: '3.1s', delay: '-1.1s', tint: 'warm', flare: true },
  { left: '69%', top: '38%', size: 28, mode: 'blink', dur: '2.2s', delay: '-0.2s', tint: 'gold', flare: false },
  { left: '76%', top: '44%', size: 38, mode: 'pulse', dur: '2.9s', delay: '-1.8s', tint: 'amber', flare: true },
  { left: '84%', top: '42%', size: 30, mode: 'blink', dur: '2.6s', delay: '-1.3s', tint: 'warm', flare: false },
  { left: '93%', top: '43%', size: 32, mode: 'flicker', dur: '3.0s', delay: '-0.5s', tint: 'gold', flare: true },
  { left: '59%', top: '52%', size: 32, mode: 'blink', dur: '2.8s', delay: '-2.0s', tint: 'warm', flare: false },
  { left: '67%', top: '51%', size: 36, mode: 'flicker', dur: '3.3s', delay: '-1.5s', tint: 'gold', flare: true },
  { left: '76%', top: '55%', size: 30, mode: 'pulse', dur: '2.4s', delay: '-0.8s', tint: 'amber', flare: false },
  { left: '88%', top: '53%', size: 34, mode: 'blink', dur: '2.9s', delay: '-2.5s', tint: 'warm', flare: true },
  { left: '57%', top: '65%', size: 34, mode: 'blink', dur: '2.5s', delay: '-1.6s', tint: 'gold', flare: true },
  { left: '64%', top: '68%', size: 30, mode: 'flicker', dur: '3.2s', delay: '-0.4s', tint: 'warm', flare: false },
  { left: '71%', top: '62%', size: 32, mode: 'pulse', dur: '2.7s', delay: '-1.9s', tint: 'amber', flare: true },
  { left: '94%', top: '61%', size: 28, mode: 'blink', dur: '2.6s', delay: '-1.0s', tint: 'gold', flare: false },
];

// Halo respirante nas chamas das velas principais
const CANDLE_HALOS = [
  { left: '73.8%', top: '70.5%', size: 84, dur: '3.1s', delay: '-0.6s' },
  { left: '80.1%', top: '65.5%', size: 96, dur: '3.7s', delay: '-1.9s' },
  { left: '78.1%', top: '76.2%', size: 88, dur: '2.8s', delay: '-1.1s' },
  { left: '86.9%', top: '70.5%', size: 92, dur: '3.4s', delay: '-2.4s' },
  { left: '92.0%', top: '74.5%', size: 78, dur: '2.9s', delay: '-0.3s' },
];

const LIGHT_MODE_CLASSES = {
  pulse: 'animate-festive-light-pulse',
  blink: 'animate-festive-light-blink',
  flicker: 'animate-festive-light-flicker',
};

const LIGHT_TINTS = {
  gold: {
    halo: 'radial-gradient(circle, rgba(255,244,194,0.88) 0%, rgba(255,210,92,0.52) 38%, transparent 74%)',
    coreShadow: '0 0 12px 3px rgba(255, 214, 98, 0.92)',
  },
  warm: {
    halo: 'radial-gradient(circle, rgba(255,250,226,0.88) 0%, rgba(255,224,140,0.48) 40%, transparent 74%)',
    coreShadow: '0 0 11px 3px rgba(255, 228, 152, 0.9)',
  },
  amber: {
    halo: 'radial-gradient(circle, rgba(255,240,184,0.88) 0%, rgba(245,158,11,0.5) 40%, transparent 74%)',
    coreShadow: '0 0 12px 3px rgba(251, 176, 52, 0.92)',
  },
};

// Coreografia propositadamente desproporcional (escala extrema, ângulos e ordem fora de sequência)
const HEADLINE_GLYPH_PRESETS = [
  { x: '-110px', y: '-80px', s: 2.85, r: -26, blur: '11px', dur: '1.08s', delay: '30ms' },  // F
  { x: '42px', y: '68px', s: 0.16, r: 32, blur: '6px', dur: '0.80s', delay: '320ms' },     // e
  { x: '-22px', y: '-128px', s: 1.95, r: -16, blur: '9px', dur: '0.94s', delay: '130ms' },  // l
  { x: '16px', y: '56px', s: 0.14, r: 38, blur: '5px', dur: '0.78s', delay: '470ms' },     // i
  { x: '125px', y: '-34px', s: 2.25, r: 24, blur: '10px', dur: '0.92s', delay: '220ms' },  // z
  null,                                                                                     // (espaço)
  { x: '-52px', y: '108px', s: 2.95, r: 22, blur: '12px', dur: '1.14s', delay: '150ms' },  // N
  { x: '68px', y: '-92px', s: 0.22, r: -28, blur: '7px', dur: '0.84s', delay: '415ms' },   // a
  { x: '106px', y: '-96px', s: 2.05, r: 24, blur: '9px', dur: '0.88s', delay: '280ms' },   // t
  { x: '-44px', y: '84px', s: 2.3, r: -22, blur: '8px', dur: '0.90s', delay: '530ms' },    // a
  { x: '146px', y: '40px', s: 2.55, r: 28, blur: '10px', dur: '0.98s', delay: '360ms' },   // l
];

const SUB_GLYPH_PRESETS = [
  { x: '-78px', y: '62px', s: 2.55, r: -30, blur: '9px', dur: '0.96s', delay: '300ms' },   // &
  null,                                                                                     // (espaço)
  { x: '64px', y: '-78px', s: 0.2, r: 24, blur: '6px', dur: '0.82s', delay: '570ms' },     // B
  { x: '-30px', y: '84px', s: 2.15, r: -18, blur: '8px', dur: '0.90s', delay: '420ms' },   // O
  { x: '88px', y: '-54px', s: 0.26, r: 30, blur: '6px', dur: '0.80s', delay: '685ms' },    // A
  { x: '22px', y: '-104px', s: 1.9, r: -24, blur: '8px', dur: '0.88s', delay: '500ms' },   // S
  null,                                                                                     // (espaço)
  { x: '-72px', y: '-64px', s: 2.45, r: 22, blur: '9px', dur: '0.95s', delay: '445ms' },   // F
  { x: '46px', y: '78px', s: 0.18, r: -28, blur: '6px', dur: '0.82s', delay: '745ms' },    // E
  { x: '112px', y: '-48px', s: 2.05, r: 26, blur: '8px', dur: '0.86s', delay: '600ms' },   // S
  { x: '-36px', y: '92px', s: 0.24, r: -20, blur: '7px', dur: '0.84s', delay: '815ms' },   // T
  { x: '78px', y: '-82px', s: 2.2, r: 28, blur: '8px', dur: '0.92s', delay: '650ms' },     // A
  { x: '132px', y: '56px', s: 1.85, r: -22, blur: '7px', dur: '0.88s', delay: '875ms' },   // S
];

function TwinkleBulb({ light, isPlaying }) {
  const modeClass = LIGHT_MODE_CLASSES[light.mode] || LIGHT_MODE_CLASSES.pulse;
  const palette = LIGHT_TINTS[light.tint] || LIGHT_TINTS.gold;
  const responsiveSize = `clamp(${Math.round(light.size * 0.48)}px, ${(light.size / 17.5).toFixed(2)}vw, ${Math.round(light.size * 1.95)}px)`;

  return (
    <span
      className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none ${modeClass}`}
      style={{
        left: light.left,
        top: light.top,
        width: responsiveSize,
        height: responsiveSize,
        '--light-dur': light.dur,
        '--light-max': light.max ?? 1,
        '--light-scale': light.flare ? 1.38 : 1.28,
        animationDelay: light.delay,
        animationPlayState: isPlaying ? 'running' : 'paused',
      }}
    >
      {/* Halo difuso envolvente */}
      <span
        className="absolute inset-0 rounded-full"
        style={{ background: palette.halo }}
      />
      {/* Filamento incandescente intenso no centro */}
      <span
        className="absolute left-1/2 top-1/2 h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFFDF2]"
        style={{ boxShadow: palette.coreShadow }}
      />
      {/* Raios cruzados sutis nos pontos principais */}
      {light.flare && (
        <>
          <span className="absolute left-1/2 top-[12%] h-[76%] w-[1.5px] -translate-x-1/2 rounded-full bg-gradient-to-b from-transparent via-[#FFF7D6]/90 to-transparent" />
          <span className="absolute left-[12%] top-1/2 h-[1.5px] w-[76%] -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-[#FFF7D6]/90 to-transparent" />
        </>
      )}
    </span>
  );
}

function KineticGlyphLine({ text, presets, isPlaying }) {
  const chars = Array.from(text);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((char, idx) => {
          if (char === ' ') {
            return (
              <span key={idx} className="inline-block w-[0.28em]">
                &nbsp;
              </span>
            );
          }

          const preset = presets[idx % presets.length] || {
            x: '0px',
            y: '40px',
            s: 1.6,
            r: -12,
            blur: '6px',
            dur: '0.85s',
            delay: `${200 + idx * 45}ms`,
          };

          return (
            <span
              key={idx}
              className="animate-festive-glyph"
              style={{
                '--lx': preset.x,
                '--ly': preset.y,
                '--ls': preset.s,
                '--lr': `${preset.r}deg`,
                '--lblur': preset.blur,
                '--ldur': preset.dur,
                animationDelay: preset.delay,
                animationPlayState: isPlaying ? 'running' : 'paused',
              }}
            >
              {char}
            </span>
          );
        })}
      </span>
    </>
  );
}

/**
 * Ecrã especial de Natal e Boas Festas em tela cheia, com luzes vivas a acenderem e apagarem
 * sobre fotografia natalícia real e letras animadas de forma desproporcional e envolvente.
 */
export default function CarouselFestiveSlide({
  durationSeconds = 10,
  isPlaying = true,
  timerKey,
  progressBarConfig = {},
  festiveText = null,
}) {
  const text = normalizeFestiveText(festiveText);
  const ariaLabel = `${text.headline || 'Mensagem de Natal'} ${text.subtitle || ''}`.trim();

  return (
    <section
      aria-label={ariaLabel}
      className="animate-festive-in relative flex h-full min-h-0 w-full flex-col justify-between overflow-hidden bg-[#1D0406]"
    >
      {/* Fotografia natalícia em tela cheia + halo quente à esquerda */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src="/images/natal-boas-festas.jpg"
          alt=""
          className={`h-full w-full object-cover object-right ${
            isPlaying ? 'animate-ken-burns' : ''
          }`}
        />

        {/* Profundidade e brilho quente da lareira/velas na metade esquerda */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 24% 45%, rgba(196, 80, 20, 0.24) 0%, rgba(110, 18, 14, 0.14) 42%, transparent 68%), linear-gradient(90deg, rgba(16, 3, 5, 0.64) 0%, rgba(22, 4, 6, 0.34) 44%, transparent 72%)',
          }}
        />

        {/* Proteção extra apenas em ecrãs estreitos onde o texto sobrepõe a árvore */}
        <div className="tv-festive-scrim absolute inset-0 bg-black/45" />
      </div>

      {/* Luzes vivas a acenderem e apagarem por toda a cena */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
        aria-hidden="true"
      >
        {AMBIENT_TWINKLE_LIGHTS.map((light, idx) => (
          <TwinkleBulb key={`ambient-${idx}`} light={light} isPlaying={isPlaying} />
        ))}

        {TREE_FAIRY_LIGHTS.map((bulb, idx) => (
          <TwinkleBulb key={`tree-${idx}`} light={bulb} isPlaying={isPlaying} />
        ))}

        {/* Brilho pulsante natural das velas acesas na mesa */}
        {CANDLE_HALOS.map((candle, idx) => (
          <span
            key={`candle-${idx}`}
            className="animate-festive-candle absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: candle.left,
              top: candle.top,
              width: `clamp(${Math.round(candle.size * 0.5)}px, ${(candle.size / 18).toFixed(2)}vw, ${Math.round(candle.size * 1.9)}px)`,
              height: `clamp(${Math.round(candle.size * 0.5)}px, ${(candle.size / 18).toFixed(2)}vw, ${Math.round(candle.size * 1.9)}px)`,
              background:
                'radial-gradient(circle, rgba(255, 226, 142, 0.6) 0%, rgba(255, 168, 56, 0.24) 48%, transparent 72%)',
              '--light-dur': candle.dur,
              animationDelay: candle.delay,
              animationPlayState: isPlaying ? 'running' : 'paused',
            }}
          />
        ))}
      </div>

      {/* Neve delicada a flutuar suavemente sobre a cena */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {SNOWFLAKES.map((flake, idx) => (
          <div
            key={idx}
            className="animate-snow-fall absolute -top-4"
            style={{
              left: flake.left,
              '--snow-dur': flake.dur,
              '--snow-drift': flake.drift,
              '--snow-opacity': flake.opacity,
              animationDelay: flake.delay,
              animationPlayState: isPlaying ? 'running' : 'paused',
            }}
          >
            <span
              className="block rounded-full bg-[#FFF7E6] blur-[0.5px]"
              style={{ width: `${flake.size}px`, height: `${flake.size}px` }}
            />
          </div>
        ))}
      </div>

      {/* Tipografia principal ampla, luminosa e convidativa */}
      <div
        key={timerKey}
        className="tv-festive-wrap relative z-10 flex flex-1 items-center px-6 py-8 sm:px-12"
      >
        <div className="tv-festive-box max-w-3xl">
          {/* Título principal gigante com entrada desproporcional letra a letra */}
          {text.headline && (
            <h2 className="tv-festive-h2 animate-festive-headline-glow font-script text-[4.5rem] font-bold leading-[0.92] text-[#FFFDF7] sm:text-[6.25rem]">
              <KineticGlyphLine
                text={text.headline}
                presets={HEADLINE_GLYPH_PRESETS}
                isPlaying={isPlaying}
              />
            </h2>
          )}

          {/* Subtítulo em dourado luminoso com entrada desproporcional */}
          {text.subtitle && (
            <p className="tv-festive-sub mt-2 font-serif-display text-4xl font-bold uppercase tracking-[0.1em] text-[#FFD66B] drop-shadow-[0_4px_18px_rgba(0,0,0,0.88)] sm:mt-3 sm:text-5xl">
              <KineticGlyphLine
                text={text.subtitle}
                presets={SUB_GLYPH_PRESETS}
                isPlaying={isPlaying}
              />
            </p>
          )}

          {/* Filete dourado luminoso único a separar o título da mensagem */}
          {(text.headline || text.subtitle) && text.message && (
            <div
              className="tv-festive-divider animate-reveal-up mt-4 h-[2px] w-4/5 max-w-lg rounded-full bg-gradient-to-r from-[#FFD166] via-[#FFE9A6]/75 to-transparent"
              style={{
                animationDelay: '680ms',
                animationPlayState: isPlaying ? 'running' : 'paused',
              }}
            />
          )}

          {/* Convite caloroso de restaurante */}
          {text.message && (
            <p
              className="tv-festive-body animate-reveal-up mt-6 max-w-2xl whitespace-pre-line font-sans text-xl font-medium leading-relaxed text-[#FFF5E8] drop-shadow-[0_3px_16px_rgba(0,0,0,0.9)] sm:mt-7 sm:text-2xl"
              style={{
                animationDelay: '780ms',
                animationPlayState: isPlaying ? 'running' : 'paused',
              }}
            >
              {renderHighlightedPhrase(
                text.message,
                'Próspero Ano Novo!',
                'font-bold text-[#FFE29A]'
              )}
            </p>
          )}

          {/* Assinatura do restaurante ampla e legível */}
          {(text.signature || text.hours) && (
            <div
              className="tv-festive-sign-wrap animate-reveal-up mt-7 pt-2 sm:mt-8"
              style={{
                animationDelay: '920ms',
                animationPlayState: isPlaying ? 'running' : 'paused',
              }}
            >
              {text.signature && (
                <p className="tv-festive-sign font-serif-display text-2xl font-semibold italic text-[#FFE399] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-4xl">
                  {text.signature}
                </p>
              )}
              {text.hours && (
                <p className="tv-festive-hours mt-1.5 text-base font-semibold tracking-wider text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-lg">
                  {renderHighlightedPhrase(
                    text.hours,
                    '08h às 22h',
                    'font-bold text-[#FFD66B]'
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Barra fina de progresso na base */}
      <SlideProgressBar
        durationSeconds={durationSeconds}
        isPlaying={isPlaying}
        timerKey={timerKey}
        show={progressBarConfig.show !== false}
        speed={progressBarConfig.speed}
        easing={progressBarConfig.easing}
        containerClassName="relative z-20 h-1.5 w-full shrink-0 overflow-hidden bg-black/35"
        fillClassName="h-full w-full bg-[#FFD166]"
      />
    </section>
  );
}
