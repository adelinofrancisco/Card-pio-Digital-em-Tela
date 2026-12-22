import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gauge,
  Lock,
  Megaphone,
  MonitorPlay,
  Palette,
  Pause,
  Play,
  QrCode,
  Radio,
  RotateCcw,
  Sparkles,
  Timer,
  Type,
} from 'lucide-react';
import {
  DEFAULT_CUSTOM_COLORS,
  normalizeCustomColors,
  normalizeHexColor,
  TV_FONT_SCALES,
  TV_GRID_SPEED_OPTIONS,
  TV_PROGRESS_EASINGS,
  TV_PROGRESS_SPEED_OPTIONS,
  TV_SPEED_OPTIONS,
} from '../../lib/tvThemes';

const COLOR_SLOTS = [
  { key: 'bg', label: 'Cor 1 · Fundo', role: 'Fundo do ecrã' },
  { key: 'pill', label: 'Cor 2 · Preços', role: 'Etiquetas e barra' },
  { key: 'sticker', label: 'Cor 3 · Selos', role: 'Selos e destaque' },
];

function ColorSlotCard({ slotKey, label, role, value, onChange }) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const handleHexInput = (e) => {
    let next = e.target.value.toUpperCase();
    if (!next.startsWith('#')) {
      next = `#${next.replace(/#/g, '')}`;
    }
    const clamped = next.slice(0, 7);
    setDraft(clamped);
    if (/^#[0-9A-F]{6}$/.test(clamped)) {
      onChange(clamped);
    }
  };

  const handleHexBlur = () => {
    const valid = normalizeHexColor(draft, null);
    if (valid) {
      setDraft(valid);
      onChange(valid);
    } else {
      setDraft(value);
    }
  };

  const colorInputId = `admin-tv-color-picker-${slotKey}`;
  const hexInputId = `admin-tv-color-hex-${slotKey}`;

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/70 p-3.5 transition hover:border-stone-600">
      <div className="flex items-center gap-3">
        <label
          htmlFor={colorInputId}
          className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 border-white/25 shadow-md transition hover:scale-105"
          style={{ backgroundColor: value }}
          title={`Escolher ${label}`}
        >
          <input
            id={colorInputId}
            type="color"
            value={value}
            onChange={(e) => onChange(normalizeHexColor(e.target.value, value))}
            aria-label={label}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <div className="min-w-0 flex-1">
          <span className="block truncate text-xs font-extrabold text-stone-100">{label}</span>
          <span className="block truncate text-[11px] text-stone-400">{role}</span>
        </div>
      </div>

      <div className="mt-2.5">
        <label htmlFor={hexInputId} className="sr-only">
          Código hexadecimal de {label}
        </label>
        <input
          id={hexInputId}
          type="text"
          value={draft}
          onChange={handleHexInput}
          onBlur={handleHexBlur}
          maxLength={7}
          spellCheck={false}
          className="w-full rounded-lg border border-stone-700 bg-black/35 px-2.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-stone-100 outline-none focus:border-amber-400"
        />
      </div>
    </div>
  );
}

/**
 * Painel seguro dentro do /admin para controlar todas as configurações visuais e reprodução remota das TVs.
 */
export default function AdminTvSettingsPanel({
  settings,
  scene,
  syncStatus,
  peerCount,
  allCategories,
  currentColorCategory,
  onUpdateSettings,
  onTogglePlay,
  onPrevSlide,
  onNextSlide,
  onToggleColorLock,
  onPreviewFestive,
  onOpenAnnouncementsTab,
  onResetDefaults,
}) {
  const customColors = normalizeCustomColors(settings.customColors);
  const isDynamicLayout = settings.layout === 'cinema' || settings.layout === 'grid';
  const isAutoCyclingActive =
    isDynamicLayout && settings.autoColorChange && !settings.lockedColorCategory;
  const isColorPaused =
    Boolean(settings.lockedColorCategory) || (isDynamicLayout && !settings.autoColorChange);

  const hasCustomColorChanges =
    customColors.bg !== DEFAULT_CUSTOM_COLORS.bg ||
    customColors.pill !== DEFAULT_CUSTOM_COLORS.pill ||
    customColors.sticker !== DEFAULT_CUSTOM_COLORS.sticker;

  const handlePickColor = (slotKey, hex) => {
    onUpdateSettings({
      customColors: {
        ...customColors,
        [slotKey]: hex,
      },
      autoColorChange: false,
      lockedColorCategory: null,
    });
  };

  const toggleCategory = (category) => {
    const current = settings.enabledCategories || [];
    if (current.length === 0) {
      onUpdateSettings({ enabledCategories: [category] });
      return;
    }
    const exists = current.includes(category);
    const next = exists ? current.filter((c) => c !== category) : [...current, category];
    onUpdateSettings({ enabledCategories: next });
  };

  return (
    <div className="space-y-5">
      {/* 1. Comando Remoto ao Vivo das TVs */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  syncStatus === 'connected'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                }`}
              >
                <Radio className="h-3 w-3" />
                <span>
                  {syncStatus === 'connected'
                    ? 'Sincronização em tempo real ativa'
                    : 'Sincronização local entre abas'}
                </span>
              </span>
              {peerCount > 0 && (
                <span className="rounded-full border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-300">
                  {peerCount} {peerCount === 1 ? 'ecrã TV ligado' : 'ecrãs TV ligados'}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  scene.isPlaying
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-red-500/45 bg-red-500/15 text-red-200 animate-pulse'
                }`}
              >
                <span>{scene.isPlaying ? 'Slides em Movimento' : 'TVs Pausadas'}</span>
              </span>
            </div>
            <h2 className="mt-2.5 text-base font-extrabold text-stone-50">
              Comando Remoto das Telas TV
            </h2>
            <p className="text-xs text-stone-400">
              {scene.isPlaying
                ? 'Todas as alterações abaixo são aplicadas de imediato em todas as televisões abertas.'
                : 'A rotação está pausada neste momento. Clique em "Retomar TVs" para os itens voltarem a rodar.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPrevSlide}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-xs font-bold text-stone-200 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                scene.isPlaying
                  ? 'border border-stone-700 bg-stone-900/80 text-stone-200 hover:border-amber-400/50 hover:text-amber-300'
                  : 'bg-amber-400 text-stone-950 shadow-md hover:bg-amber-300'
              }`}
            >
              {scene.isPlaying ? <Pause className="h-4 w-4 text-amber-400" /> : <Play className="h-4 w-4" />}
              <span>{scene.isPlaying ? 'Pausar TVs' : 'Retomar TVs'}</span>
            </button>

            <button
              type="button"
              onClick={onNextSlide}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-xs font-bold text-stone-200 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <span>Próximo</span>
              <ChevronRight className="h-4 w-4" />
            </button>

            {isDynamicLayout && (
              <button
                type="button"
                onClick={onToggleColorLock}
                title={`Congelar ou retomar rotação na cor (${currentColorCategory})`}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  isColorPaused
                    ? 'border-amber-400 bg-amber-400 text-stone-950'
                    : 'border-stone-700 bg-stone-900/80 text-stone-200 hover:border-amber-400/50'
                }`}
              >
                {isColorPaused ? <Lock className="h-3.5 w-3.5" /> : <Palette className="h-3.5 w-3.5 text-amber-400" />}
                <span>{isColorPaused ? 'Cor fixa' : 'Pausar cor'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-xs font-semibold text-stone-300 transition hover:border-red-400/50 hover:text-red-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Repor Padrão</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Formato do Carrossel */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <label className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
          <MonitorPlay className="h-4 w-4" />
          <span>Formato do Carrossel</span>
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ layout: 'vitrine' })}
            className={`rounded-2xl border p-4 text-left transition ${
              settings.layout === 'vitrine'
                ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/25'
                : 'border-stone-800 bg-stone-900/60 hover:border-stone-600'
            }`}
          >
            <span className="block text-sm font-extrabold text-white">Vitrine Dupla</span>
            <span className="mt-1 block text-xs text-stone-400">
              Foto grande + QR à esquerda e lista de até 3 pratos com preços à direita.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ layout: 'cinema' })}
            className={`rounded-2xl border p-4 text-left transition ${
              settings.layout === 'cinema'
                ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/25'
                : 'border-stone-800 bg-stone-900/60 hover:border-stone-600'
            }`}
          >
            <span className="block text-sm font-extrabold text-white">
              Modo Cinema (1 Prato Grande)
            </span>
            <span className="mt-1 block text-xs text-stone-400">
              Cada prato em tela cheia com fotografia gigante e cor sólida por categoria.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ layout: 'grid' })}
            className={`rounded-2xl border p-4 text-left transition ${
              settings.layout === 'grid'
                ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/25'
                : 'border-stone-800 bg-stone-900/60 hover:border-stone-600'
            }`}
          >
            <span className="block text-sm font-extrabold text-white">Grelha 3×3 (Padrão)</span>
            <span className="mt-1 block text-xs text-stone-400">
              3 linhas × 3 colunas com cartões grandes (só prato e preço) em sequência.
            </span>
          </button>
        </div>
      </section>

      {/* 3. Cores Personalizáveis (3 Cores + Rotação por Categoria) */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
            <Palette className="h-4 w-4" />
            <span>Cores do Restaurante</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {hasCustomColorChanges && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    customColors: { ...DEFAULT_CUSTOM_COLORS },
                    autoColorChange: false,
                    lockedColorCategory: null,
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-stone-700 bg-stone-900 px-3 py-1 text-[11px] font-bold text-stone-300 transition hover:border-stone-500 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Repor padrão</span>
              </button>
            )}

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-3 py-1 text-xs font-bold text-stone-200">
              <input
                type="checkbox"
                checked={Boolean(settings.autoColorChange && !settings.lockedColorCategory)}
                onChange={(e) =>
                  onUpdateSettings({
                    autoColorChange: e.target.checked,
                    lockedColorCategory: null,
                  })
                }
                className="h-4 w-4 accent-amber-500"
              />
              <span>
                Mudar cor por categoria
                {settings.layout === 'vitrine' ? ' (Cinema e Grelha)' : ''}
              </span>
            </label>
          </div>
        </div>

        {settings.lockedColorCategory && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-xs text-amber-100">
            <span>
              Cor pausada em <strong>{settings.lockedColorCategory}</strong>.
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings(
                  settings.layout === 'vitrine'
                    ? { lockedColorCategory: null }
                    : { autoColorChange: true, lockedColorCategory: null }
                )
              }
              className="rounded-lg border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-100 transition hover:bg-amber-400/35"
            >
              {settings.layout === 'vitrine'
                ? 'Usar minhas 3 cores'
                : 'Ativar troca automática'}
            </button>
          </div>
        )}

        <div
          className={`grid grid-cols-1 gap-3 sm:grid-cols-3 ${
            isAutoCyclingActive ? 'opacity-75' : ''
          }`}
        >
          {COLOR_SLOTS.map((slot) => (
            <ColorSlotCard
              key={slot.key}
              slotKey={slot.key}
              label={slot.label}
              role={slot.role}
              value={customColors[slot.key]}
              onChange={(hex) => handlePickColor(slot.key, hex)}
            />
          ))}
        </div>
      </section>

      {/* 4. Velocidade dos Slides & Tempo na Tela + Tipografia */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
              Velocidade dos Slides &amp; Tempo na Tela
            </span>
          </div>
          <span className="text-[11px] text-stone-400">
            Ajuste rápido ou ao segundo — reflete em todas as TVs
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Tempo por Produto (Vitrine & Cinema) */}
          <div
            className={`rounded-xl border p-4 transition ${
              settings.layout !== 'grid'
                ? 'border-amber-400/50 bg-amber-500/5'
                : 'border-stone-800/90 bg-stone-900/50'
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-stone-100">
                <Timer className="h-3.5 w-3.5 text-amber-400" />
                <span>Slides (Vitrine &amp; Cinema)</span>
                {settings.layout !== 'grid' && (
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-stone-950">
                    Em uso
                  </span>
                )}
              </span>
              <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[11px] font-black text-amber-300">
                {settings.intervalSeconds}s / slide
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {TV_SPEED_OPTIONS.map((opt) => {
                const active = settings.intervalSeconds === opt.seconds;
                return (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => onUpdateSettings({ intervalSeconds: opt.seconds })}
                    className={`rounded-xl border px-2 py-2 text-center transition ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-stone-950 font-black'
                        : 'border-stone-800 bg-stone-900/80 text-stone-200 hover:border-stone-600'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">{opt.label}</span>
                    <span className={`block text-[10px] ${active ? 'text-stone-900' : 'text-stone-400'}`}>
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-3">
              <span className="text-[11px] font-semibold text-stone-400">1s</span>
              <input
                type="range"
                min={1}
                max={30}
                value={Math.min(30, Math.max(1, Number(settings.intervalSeconds) || 5))}
                onChange={(e) => onUpdateSettings({ intervalSeconds: Number(e.target.value) })}
                aria-label="Tempo por slide em Vitrine e Cinema"
                className="h-1.5 flex-1 cursor-pointer accent-amber-400"
              />
              <span className="text-[11px] font-semibold text-stone-400">30s</span>
            </div>
          </div>

          {/* Tempo por Página na Grelha 3x3 & Anúncios */}
          <div
            className={`rounded-xl border p-4 transition ${
              settings.layout === 'grid'
                ? 'border-amber-400/50 bg-amber-500/5'
                : 'border-stone-800/90 bg-stone-900/50'
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-stone-100">
                <Timer className="h-3.5 w-3.5 text-amber-400" />
                <span>Páginas (Grelha 3×3 &amp; Anúncios)</span>
                {settings.layout === 'grid' && (
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-stone-950">
                    Em uso
                  </span>
                )}
              </span>
              <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[11px] font-black text-amber-300">
                {settings.gridIntervalSeconds ?? 6}s / tela
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {TV_GRID_SPEED_OPTIONS.map((opt) => {
                const active = (settings.gridIntervalSeconds ?? 6) === opt.seconds;
                return (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => onUpdateSettings({ gridIntervalSeconds: opt.seconds })}
                    className={`rounded-xl border px-2 py-2 text-center transition ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-stone-950 font-black'
                        : 'border-stone-800 bg-stone-900/80 text-stone-200 hover:border-stone-600'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">{opt.label}</span>
                    <span className={`block text-[10px] ${active ? 'text-stone-900' : 'text-stone-400'}`}>
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-3">
              <span className="text-[11px] font-semibold text-stone-400">2s</span>
              <input
                type="range"
                min={2}
                max={30}
                value={Math.min(30, Math.max(2, Number(settings.gridIntervalSeconds) || 6))}
                onChange={(e) => onUpdateSettings({ gridIntervalSeconds: Number(e.target.value) })}
                aria-label="Tempo por página na Grelha 3×3 e Anúncios"
                className="h-1.5 flex-1 cursor-pointer accent-amber-400"
              />
              <span className="text-[11px] font-semibold text-stone-400">30s</span>
            </div>
          </div>
        </div>

        {/* Configuração específica da Barra de Progresso na base das TVs */}
        <div className="mt-4 rounded-xl border border-stone-800/90 bg-stone-900/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-stone-100">
                Velocidade da Barra de Progresso (base da TV)
              </span>
              <p className="text-[11px] text-stone-400">
                Controle a rapidez e o movimento da barra de avanço na parte inferior do ecrã
                {settings.showProgressBar !== false && (
                  <>
                    {' '}
                    · Duração atual da barra:{' '}
                    <strong className="text-amber-300">
                      {Math.max(
                        0.6,
                        (settings.layout === 'grid'
                          ? Number(settings.gridIntervalSeconds) || 6
                          : Number(settings.intervalSeconds) || 5) /
                          (Number(settings.progressBarSpeed) || 1)
                      ).toFixed(1)}
                      s
                    </strong>
                  </>
                )}
              </p>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-700 bg-stone-950/60 px-3 py-1.5 text-xs font-bold text-stone-200 transition hover:border-amber-400/50">
              <input
                type="checkbox"
                checked={settings.showProgressBar !== false}
                onChange={(e) => onUpdateSettings({ showProgressBar: e.target.checked })}
                className="h-4 w-4 accent-amber-400"
              />
              <span>Mostrar Barra</span>
            </label>
          </div>

          {settings.showProgressBar !== false && (
            <div className="mt-3.5 grid gap-4 lg:grid-cols-12">
              <div className="space-y-2.5 lg:col-span-7">
                <div className="grid grid-cols-5 gap-1.5">
                  {TV_PROGRESS_SPEED_OPTIONS.map((opt) => {
                    const current = Number(settings.progressBarSpeed ?? 1);
                    const active = Math.abs(current - opt.speed) < 0.05;
                    return (
                      <button
                        key={opt.speed}
                        type="button"
                        onClick={() => onUpdateSettings({ progressBarSpeed: opt.speed })}
                        className={`rounded-xl border px-1.5 py-2 text-center transition ${
                          active
                            ? 'border-amber-400 bg-amber-400 text-stone-950 font-black'
                            : 'border-stone-800 bg-stone-900/80 text-stone-200 hover:border-stone-600'
                        }`}
                      >
                        <span className="block text-xs font-extrabold">{opt.label}</span>
                        <span className={`block text-[10px] ${active ? 'text-stone-900' : 'text-stone-400'}`}>
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-stone-400">0.5×</span>
                  <input
                    type="range"
                    min={0.5}
                    max={3}
                    step={0.1}
                    value={Math.min(3, Math.max(0.5, Number(settings.progressBarSpeed ?? 1)))}
                    onChange={(e) =>
                      onUpdateSettings({
                        progressBarSpeed: Math.round(Number(e.target.value) * 10) / 10,
                      })
                    }
                    aria-label="Multiplicador de velocidade da barra de progresso"
                    className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                  />
                  <span className="font-mono text-[11px] font-bold text-amber-300">
                    {(Number(settings.progressBarSpeed ?? 1)).toFixed(1)}×
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 lg:col-span-5">
                <span className="block text-[11px] font-bold text-stone-300">
                  Ritmo de preenchimento da barra
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {TV_PROGRESS_EASINGS.map((easeOpt) => {
                    const active = (settings.progressBarEasing || 'linear') === easeOpt.id;
                    return (
                      <button
                        key={easeOpt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ progressBarEasing: easeOpt.id })}
                        className={`rounded-xl border px-2 py-2 text-center transition ${
                          active
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200 font-bold'
                            : 'border-stone-800 bg-stone-900/80 text-stone-300 hover:border-stone-600'
                        }`}
                      >
                        <span className="block text-[11px] font-extrabold">{easeOpt.label}</span>
                        <span className="block text-[9px] text-stone-400">{easeOpt.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
            <Type className="h-4 w-4" />
            <span>Tamanho da Letra (TV)</span>
          </label>
          <span className="text-[11px] text-stone-400">Ajuste proporcional sem cortar o layout</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {Object.values(TV_FONT_SCALES).map((scaleOpt) => {
            const active = (settings.fontSize || 'normal') === scaleOpt.id;
            return (
              <button
                key={scaleOpt.id}
                type="button"
                onClick={() => onUpdateSettings({ fontSize: scaleOpt.id })}
                className={`rounded-xl border px-3 py-2.5 text-center transition ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-stone-950 font-black'
                    : 'border-stone-800 bg-stone-900/70 text-stone-200 hover:border-stone-600'
                }`}
              >
                <span className="block text-sm font-extrabold">{scaleOpt.label}</span>
                <span className={`block text-[11px] ${active ? 'text-stone-900' : 'text-stone-400'}`}>
                  {scaleOpt.hint}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Categorias em Exibição e Extras */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
              Categorias a Passar nas TVs
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ enabledCategories: [] })}
              className="text-xs font-bold text-amber-300 underline-offset-2 hover:underline"
            >
              Mostrar Todas
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {allCategories.map((cat) => {
              const allActive =
                !settings.enabledCategories || settings.enabledCategories.length === 0;
              const selected = allActive || settings.enabledCategories.includes(cat);

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    selected
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-stone-800 bg-stone-900/60 text-stone-400 hover:border-stone-600'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-stone-800 bg-[#191f1b] p-4 transition hover:border-stone-600">
            <div className="flex items-center gap-3">
              <QrCode className="h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <span className="block text-sm font-bold text-white">QR Code nas TVs</span>
                <span className="block text-[11px] text-stone-400">
                  Para clientes abrirem a lista /lista
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showQrBadge}
              onChange={(e) => onUpdateSettings({ showQrBadge: e.target.checked })}
              className="h-5 w-5 shrink-0 accent-amber-500"
            />
          </label>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-stone-800 bg-[#191f1b] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Megaphone className="h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <span className="block text-sm font-bold text-white">Poste de Anúncio (TV)</span>
                  <span className="block text-[11px] text-stone-400">
                    Ativo:{' '}
                    <strong className="text-amber-300">
                      {settings.activeAnnouncementId && settings.activeAnnouncementId !== 'natal'
                        ? (settings.announcements || []).find(
                            (a) => a.id === settings.activeAnnouncementId
                          )?.title || 'Anúncio Personalizado'
                        : 'Boas Festas (Natal)'}
                    </strong>
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showFestiveSlide !== false}
                onChange={(e) => onUpdateSettings({ showFestiveSlide: e.target.checked })}
                className="h-5 w-5 shrink-0 accent-amber-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onPreviewFestive}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-red-600/20 px-3 py-1.5 text-xs font-extrabold text-red-200 transition hover:bg-red-600/35"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Mostrar Agora</span>
              </button>
              {onOpenAnnouncementsTab && (
                <button
                  type="button"
                  onClick={onOpenAnnouncementsTab}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>Gerir Anúncios</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
