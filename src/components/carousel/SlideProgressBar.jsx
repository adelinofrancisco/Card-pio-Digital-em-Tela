/**
 * Barra de progresso animada na base do ecrã TV, com visibilidade, velocidade e curva configuráveis no /admin.
 */
export default function SlideProgressBar({
  durationSeconds,
  isPlaying = true,
  timerKey,
  show = true,
  speed = 1,
  easing = 'linear',
  containerClassName = 'h-1.5 w-full overflow-hidden rounded-full bg-black/25',
  fillClassName = 'h-full w-full rounded-full bg-amber-400',
  fillStyle = {},
}) {
  if (!show) return null;

  const baseSeconds = Math.max(1, Number(durationSeconds) || 5);
  const safeSpeed = Math.min(3, Math.max(0.5, Number(speed) || 1));
  const effectiveDuration = Math.max(0.6, baseSeconds / safeSpeed);
  const safeEasing =
    easing === 'ease-out' || easing === 'ease-in-out' ? easing : 'linear';

  return (
    <div className={`tv-progress-bar ${containerClassName}`}>
      <div
        key={`${timerKey}-${safeSpeed}-${safeEasing}`}
        className={`animate-progress-fill ${fillClassName}`}
        style={{
          animationDuration: `${effectiveDuration.toFixed(2)}s`,
          animationTimingFunction: safeEasing,
          animationPlayState: isPlaying ? 'running' : 'paused',
          ...fillStyle,
        }}
      />
    </div>
  );
}
