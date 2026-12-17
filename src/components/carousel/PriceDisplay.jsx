import { splitKwanzaParts } from '../../lib/formatters';

/**
 * Exibição tipográfica de alto contraste para preços em Kwanzas em ecrãs de TV
 */
export default function PriceDisplay({
  value,
  size = 'md',
  className = '',
  currencyClassName = '',
}) {
  const { integer, decimal, currency } = splitKwanzaParts(value);

  const sizeStyles = {
    sm: {
      integer: 'text-base sm:text-lg font-black tracking-tight',
      decimal: 'text-[11px] font-bold opacity-85',
      currency: 'text-[10px] font-extrabold tracking-wider opacity-90',
    },
    md: {
      integer: 'tv-price-md-int text-xl sm:text-2xl font-black tracking-tight leading-none',
      decimal: 'tv-price-md-dec text-xs sm:text-sm font-bold opacity-85',
      currency: 'tv-price-md-cur text-xs font-extrabold tracking-wider opacity-90',
    },
    grid: {
      integer: 'tv-price-grid-int text-2xl sm:text-3xl font-black tracking-tight leading-none',
      decimal: 'tv-price-grid-dec text-xs sm:text-sm font-extrabold opacity-90',
      currency: 'tv-price-grid-cur text-xs sm:text-sm font-black tracking-wider opacity-95',
    },
    lg: {
      integer: 'tv-price-lg-int text-3xl sm:text-4xl font-black tracking-tight leading-none',
      decimal: 'tv-price-lg-dec text-base sm:text-lg font-extrabold opacity-90',
      currency: 'tv-price-lg-cur text-sm sm:text-base font-black tracking-widest opacity-95',
    },
    hero: {
      integer: 'tv-price-hero-int text-4xl sm:text-5xl font-black tracking-tight leading-none',
      decimal: 'tv-price-hero-dec text-lg sm:text-xl font-extrabold opacity-90',
      currency: 'tv-price-hero-cur text-base sm:text-lg font-black tracking-widest opacity-95',
    },
  }[size] || {
    integer: 'text-xl font-black',
    decimal: 'text-xs font-bold',
    currency: 'text-xs font-extrabold',
  };

  return (
    <span className={`inline-flex items-baseline gap-1 min-[2200px]:gap-2.5 tabular-nums ${className}`}>
      <span className={sizeStyles.integer}>{integer}</span>
      <span className={sizeStyles.decimal}>{decimal}</span>
      <span className={`${sizeStyles.currency} ${currencyClassName}`}>{currency}</span>
    </span>
  );
}
