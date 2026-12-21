import { useEffect, useState } from 'react';
import { EyeOff, MonitorPlay, Palette, QrCode, Radio, RotateCcw, SlidersHorizontal, Sparkles, Timer, Type, X } from 'lucide-react';
import {
  DEFAULT_CUSTOM_COLORS,
  normalizeCustomColors,
  normalizeHexColor,
  TV_FONT_SCALES,
} from '../../lib/tvThemes';

const SPEED_OPTIONS = [
  { seconds: 4, label: '4s', hint: 'Dinâmico' },
  { seconds: 6, label: '6s', hint: 'Equilibrado' },
  { seconds: 9, label: '9s', hint: 'Confortável' },
  { seconds: 14, label: '14s', hint: 'Leitura Calma' },
];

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

  const colorInputId = `tv-color-picker-${slotKey}`;
  const hexInputId = `tv-color-hex-${slotKey}`;

  return (
    <div className="rounded-2xl border border-white/12 bg-white/5 p-3.5 transition hover:border-white/25">
      <div className="flex items-center gap-3">
        <label
          htmlFor={colorInputId}
          className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 border-white/30 shadow-md transition hover:scale-105"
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
          <span className="block truncate text-xs font-extrabold text-white">{label}</span>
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
          className="w-full rounded-lg border border-white/15 bg-black/30 px-2.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-stone-100 outline-none focus:border-amber-400"
        />
      </div>
    </div>
  );
}

export default function CarouselSettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  allCategories,
  onResetDefaults,
  onPreviewFestive,
  syncStatus = 'local',
}) {
  if (!isOpen) return null;

  const toggleCategory = (category) => {
    const current = settings.enabledCategories || [];
    if (current.length === 0) {
      // Estava em "Todas"; ao clicar numa categoria, deixa todas menos essa? Ou seleciona só essa?
      // Mais intuitivo: ativa modo seletivo começando apenas pelas restantes ou apenas por esta.
      onUpdateSettings({ enabledCategories: [category] });
      return;
    }

    const exists = current.includes(category);
    const next = exists
      ? current.filter((c) => c !== category)
      : [...current, category];

    onUpdateSettings({ enabledCategories: next });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tv-settings-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-500/30 bg-[#1f0d0b] text-stone-100 shadow-2xl">
        {/* Cabeçalho */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-amber-500/20 bg-[#1f0d0b]/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5383B] text-white">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 id="tv-settings-title" className="text-lg font-extrabold text-white">
                Configurações do Menu Carrossel (TV)
              </h2>
              <p className="text-xs text-amber-200/75">
                Personalize as cores, o tamanho da letra, o ritmo e o visual para a tela do restaurante
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold ${
                  syncStatus === 'connected' ? 'text-emerald-300' : 'text-amber-300/85'
                }`}
              >
                <Radio className="h-3 w-3" />
                <span>
                  {syncStatus === 'connected'
                    ? 'Sincronização total em tempo real ativa entre todas as TVs (cenas, cores, letras, formato e playlist)'
                    : 'Sincronização total local ativa entre abas do navegador (cenas, cores, letras, formato e playlist)'}
                </span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="rounded-xl p-2 text-stone-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Modo de Exibição */}
          <div>
            <label className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-300">
              <MonitorPlay className="h-4 w-4" />
              <span>Formato do Carrossel</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ layout: 'vitrine' })}
                className={`rounded-2xl border p-4 text-left transition ${
                  settings.layout === 'vitrine'
                    ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/30'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <span className="block text-sm font-extrabold text-white">
                  Vitrine Dupla
                </span>
                <span className="mt-1 block text-xs text-stone-300">
                  Foto grande em destaque à esquerda + lista de até 3 produtos com preços à direita.
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ layout: 'cinema' })}
                className={`rounded-2xl border p-4 text-left transition ${
                  settings.layout === 'cinema'
                    ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/30'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <span className="block text-sm font-extrabold text-white">
                  Modo Cinema (1 Prato Grande)
                </span>
                <span className="mt-1 block text-xs text-stone-300">
                  Cada prato aparece em tela cheia com fotografia gigante e cor sólida por categoria.
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ layout: 'grid' })}
                className={`rounded-2xl border p-4 text-left transition ${
                  settings.layout === 'grid'
                    ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/30'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <span className="block text-sm font-extrabold text-white">
                  Grelha 3×3 (Padrão)
                </span>
                <span className="mt-1 block text-xs text-stone-300">
                  3 linhas × 3 colunas com cartões grandes (só prato e preço), deslizando da direita para a esquerda.
                </span>
              </button>
            </div>
          </div>

          {/* Paleta de Cores Personalizável (3 Cores + Rotação por Categoria) */}
          {(() => {
            const customColors = normalizeCustomColors(settings.customColors);
            const isAutoCyclingActive =
              (settings.layout === 'cinema' || settings.layout === 'grid') &&
              settings.autoColorChange &&
              !settings.lockedColorCategory;
            const hasCustomChanges =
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

            return (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-300">
                    <Palette className="h-4 w-4" />
                    <span>Cores do Restaurante</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {hasCustomChanges && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            customColors: { ...DEFAULT_CUSTOM_COLORS },
                            autoColorChange: false,
                            lockedColorCategory: null,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-stone-300 transition hover:bg-white/10 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Repor padrão</span>
                      </button>
                    )}

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-stone-200">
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
              </div>
            );
          })()}

          {/* Tamanho da Letra (TV) */}
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-300">
                <Type className="h-4 w-4" />
                <span>Tamanho da Letra (TV)</span>
              </label>
              <span className="text-[11px] text-stone-400">
                Ajuste proporcional sem quebrar os cartões
              </span>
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
                        : 'border-white/10 bg-white/5 text-stone-200 hover:border-white/25'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">{scaleOpt.label}</span>
                    <span
                      className={`block text-[11px] ${
                        active ? 'text-stone-900' : 'text-stone-400'
                      }`}
                    >
                      {scaleOpt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Velocidade */}
          <div>
            <label className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-300">
              <Timer className="h-4 w-4" />
              <span>Tempo por Produto</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SPEED_OPTIONS.map((opt) => {
                const active = settings.intervalSeconds === opt.seconds;
                return (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => onUpdateSettings({ intervalSeconds: opt.seconds })}
                    className={`rounded-xl border px-3 py-2.5 text-center transition ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-stone-950 font-black'
                        : 'border-white/10 bg-white/5 text-stone-200 hover:border-white/25'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">{opt.label}</span>
                    <span className={`block text-[11px] ${active ? 'text-stone-900' : 'text-stone-400'}`}>
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtro de Categorias exibidas na TV */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                Categorias a Passar no Ecrã
              </span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ enabledCategories: [] })}
                className="text-xs font-bold text-amber-400 hover:text-amber-300"
              >
                Mostrar Todas
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {allCategories.map((cat) => {
                const isAll = !settings.enabledCategories || settings.enabledCategories.length === 0;
                const isSelected = isAll || settings.enabledCategories.includes(cat);

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? 'border-amber-400/70 bg-amber-400/20 text-amber-100'
                        : 'border-white/10 bg-white/5 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opções extras */}
          <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <QrCode className="h-4 w-4 text-amber-400" />
                <div>
                  <span className="block text-sm font-bold text-white">QR Code no Rodapé</span>
                  <span className="block text-[11px] text-stone-400">
                    Para clientes abrirem a lista no telemóvel
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showQrBadge}
                onChange={(e) => onUpdateSettings({ showQrBadge: e.target.checked })}
                className="h-5 w-5 accent-amber-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <span className="block text-sm font-bold text-white">Auto-Ocultar Botões</span>
                <span className="block text-[11px] text-stone-400">
                  Atenua controlos quando o rato estiver parado
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoDimControls}
                onChange={(e) => onUpdateSettings({ autoDimControls: e.target.checked })}
                className="h-5 w-5 accent-amber-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 sm:col-span-2">
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-4 w-4 text-amber-400" />
                <div>
                  <span className="block text-sm font-bold text-white">Ocultar Barra Superior</span>
                  <span className="block text-[11px] text-stone-400">
                    Esconde filtros e botões no topo (prima H ou mova o rato para o canto direito para voltar)
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.hideHeader)}
                onChange={(e) => onUpdateSettings({ hideHeader: e.target.checked })}
                className="h-5 w-5 accent-amber-500"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 sm:col-span-2">
              <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[#FFD166]" />
                <div>
                  <span className="block text-sm font-bold text-white">
                    Cartão de Natal &amp; Boas Festas
                  </span>
                  <span className="block text-[11px] text-stone-400">
                    Exibe uma mensagem festiva animada sempre que todos os produtos terminam de passar
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showFestiveSlide !== false}
                  onChange={(e) => onUpdateSettings({ showFestiveSlide: e.target.checked })}
                  className="ml-auto h-5 w-5 accent-amber-500"
                />
              </label>

              {onPreviewFestive && (
                <button
                  type="button"
                  onClick={() => {
                    onPreviewFestive();
                    onClose();
                  }}
                  className="rounded-xl border border-[#FFD166]/45 bg-[#8E0E1D] px-3 py-1.5 text-xs font-extrabold text-[#FFD166] transition hover:brightness-115"
                >
                  Pré-visualizar
                </button>
              )}
            </div>
          </div>

          {/* Ações */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-bold text-stone-300 transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Repor Padrão</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#E5383B] px-6 py-2.5 text-sm font-black text-white shadow-lg transition hover:bg-[#c8232c]"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
