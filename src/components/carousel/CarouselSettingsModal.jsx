import { Check, EyeOff, MonitorPlay, Palette, QrCode, Radio, RotateCcw, SlidersHorizontal, Sparkles, Timer, X } from 'lucide-react';
import { TV_THEMES } from '../../lib/tvThemes';

const SPEED_OPTIONS = [
  { seconds: 4, label: '4s', hint: 'Dinâmico' },
  { seconds: 6, label: '6s', hint: 'Equilibrado' },
  { seconds: 9, label: '9s', hint: 'Confortável' },
  { seconds: 14, label: '14s', hint: 'Leitura Calma' },
];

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
                Personalize as cores, o ritmo e o visual para a tela do restaurante
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold ${
                  syncStatus === 'connected' ? 'text-emerald-300' : 'text-amber-300/85'
                }`}
              >
                <Radio className="h-3 w-3" />
                <span>
                  {syncStatus === 'connected'
                    ? 'Sincronização total em tempo real ativa entre todas as TVs (cenas, cores, formato e playlist)'
                    : 'Sincronização total local ativa entre abas do navegador (cenas, cores, formato e playlist)'}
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
                  Foto grande em destaque à esquerda + lista de 3 a 4 produtos com preços à direita.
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

          {/* Paleta de Cores */}
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-300">
                <Palette className="h-4 w-4" />
                <span>Cores do Restaurante</span>
              </label>

              {(settings.layout === 'cinema' || settings.layout === 'grid') && (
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
                  <span>Mudar cor por categoria</span>
                </label>
              )}
            </div>

            {(settings.layout === 'cinema' || settings.layout === 'grid') &&
              settings.autoColorChange &&
              !settings.lockedColorCategory && (
                <p className="mb-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
                  As cores mudam automaticamente a cada categoria. Pode pausar no botão <strong>Pausar cor</strong> ou escolher uma cor fixa abaixo.
                </p>
              )}

            {settings.lockedColorCategory && (
              <p className="mb-3 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-xs text-amber-100">
                Cor fixa congelada em <strong>{settings.lockedColorCategory}</strong>. Ative <em>Mudar cor por categoria</em> ou escolha um tema fixo abaixo.
              </p>
            )}

            <div
              className={`grid gap-3 sm:grid-cols-2 ${
                (settings.layout === 'cinema' || settings.layout === 'grid') &&
                settings.autoColorChange &&
                !settings.lockedColorCategory
                  ? 'opacity-70'
                  : ''
              }`}
            >
              {Object.values(TV_THEMES).map((themeOption) => {
                const active =
                  settings.themeId === themeOption.id &&
                  (settings.layout === 'vitrine' ||
                    (!settings.autoColorChange && !settings.lockedColorCategory));
                return (
                  <button
                    key={themeOption.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        themeId: themeOption.id,
                        autoColorChange:
                          settings.layout === 'vitrine' ? settings.autoColorChange : false,
                        lockedColorCategory: null,
                      })
                    }
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/30'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {themeOption.swatch.map((hex) => (
                          <span
                            key={hex}
                            className="h-4 w-4 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {active && <Check className="h-4 w-4 text-amber-400" />}
                    </div>
                    <span className="block text-sm font-extrabold text-white">
                      {themeOption.name}
                    </span>
                    <span className="mt-1 block text-[11px] leading-snug text-stone-300">
                      {themeOption.description}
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
