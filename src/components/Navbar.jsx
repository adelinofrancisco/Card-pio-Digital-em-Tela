import { Link } from 'react-router-dom';
import { Clock, MapPin, Tv, UtensilsCrossed } from 'lucide-react';
import { RESTAURANT_INFO } from '../lib/formatters';

export default function Navbar() {
  return (
    <header className="relative overflow-hidden border-b border-amber-500/20 bg-gradient-to-b from-[#250b09] via-[#1d0908] to-[#170807]/95">
      {/* Brilhos quentes paprika e açafrão */}
      <div
        className="pointer-events-none absolute -top-24 left-1/4 h-44 w-96 -translate-x-1/2 rounded-full bg-[#E5383B]/18 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 right-1/4 h-44 w-96 translate-x-1/2 rounded-full bg-amber-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-4xl px-4 pb-5 pt-6 sm:px-6 sm:pb-6 sm:pt-7">
        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:items-center sm:text-left">
          {/* Identidade do Restaurante */}
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300/90">
              <UtensilsCrossed className="h-3.5 w-3.5 text-[#E5383B]" />
              <span>{RESTAURANT_INFO.socialHandle || '4E&F, Lda'}</span>
            </div>

            <h1 className="font-script text-4xl font-bold tracking-wide text-[#fff8f0] drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-5xl">
              {RESTAURANT_INFO.name}
            </h1>
          </div>

          {/* Badges de localização, horário e atalho para o Modo TV Carrossel */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-stone-100 sm:justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-[#2d120f]/85 px-3 py-1.5 shadow-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5383B]" />
              <span>{RESTAURANT_INFO.location}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-[#2d120f]/85 px-3 py-1.5 shadow-sm">
              <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{RESTAURANT_INFO.hours}</span>
            </span>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E5383B] to-[#F59E0B] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110"
            >
              <Tv className="h-3.5 w-3.5" />
              <span>Modo Carrossel TV</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
