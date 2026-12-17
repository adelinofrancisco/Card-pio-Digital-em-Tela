import { useEffect, useState } from 'react';
import { Coffee, CupSoda, UtensilsCrossed } from 'lucide-react';

function getFallbackIcon(categoria) {
  const lower = (categoria || '').toLowerCase();
  if (lower.includes('café') || lower.includes('chá')) return Coffee;
  if (lower.includes('sumo') || lower.includes('bebida')) return CupSoda;
  return UtensilsCrossed;
}

/**
 * Imagem do prato com fallback por categoria e animação opcional Ken Burns
 */
export default function DishPhoto({
  src,
  alt,
  categoria,
  animate = false,
  className = '',
  iconClassName = 'h-12 w-12',
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const FallbackIcon = getFallbackIcon(categoria);

  if (!src || hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#2a110e] text-amber-300/80 ${className}`}
      >
        <FallbackIcon className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setHasError(true)}
      className={`h-full w-full object-cover ${animate ? 'animate-ken-burns' : ''} ${className}`}
    />
  );
}
