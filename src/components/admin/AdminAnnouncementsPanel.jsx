import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  Trash2,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { uploadLocalAnnouncementImage } from '../../lib/imageUpload';
import { DEFAULT_FESTIVE_TEXT, normalizeFestiveText } from '../../lib/tvThemes';

const TAG_SUGGESTIONS = ['Promoção', 'Novidade', 'Evento', 'Aviso', 'Horário'];

const EMPTY_DRAFT = {
  tag: 'Promoção',
  title: '',
  message: '',
  imageUrl: '',
  footerNote: '',
};

/**
 * Gestor de Anúncios nas TVs dentro do /admin:
 * - Mantém o cartão padrão de Natal (Boas Festas) pronto a usar;
 * - Permite criar e gerir anúncios próprios carregando uma foto e escrevendo uma mensagem.
 */
export default function AdminAnnouncementsPanel({
  settings,
  syncStatus,
  peerCount,
  onUpdateSettings,
  onPreviewActiveAd,
  onToast,
}) {
  const announcements = Array.isArray(settings.announcements) ? settings.announcements : [];
  const activeId = settings.activeAnnouncementId || 'natal';
  const showPostEnabled = settings.showFestiveSlide !== false;

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  const [editingNatal, setEditingNatal] = useState(false);
  const [natalDraft, setNatalDraft] = useState(() =>
    normalizeFestiveText(settings.festiveText)
  );
  const [natalError, setNatalError] = useState('');

  useEffect(() => {
    setNatalDraft(normalizeFestiveText(settings.festiveText));
  }, [settings.festiveText]);

  const currentFestiveText = normalizeFestiveText(settings.festiveText);
  const activeCustomAd =
    activeId !== 'natal' ? announcements.find((a) => a.id === activeId) || null : null;

  const handleSaveNatalText = ({ activateNow = true } = {}) => {
    const cleaned = normalizeFestiveText(natalDraft);
    if (!cleaned.headline && !cleaned.subtitle && !cleaned.message) {
      setNatalError('Escreva pelo menos um título ou mensagem para o anúncio de Natal.');
      return;
    }
    setNatalError('');
    onUpdateSettings({
      festiveText: cleaned,
      ...(activateNow ? { activeAnnouncementId: 'natal', showFestiveSlide: true } : {}),
    });
    onToast?.(
      activateNow
        ? 'Textos do anúncio de Natal guardados e exibidos nas TVs!'
        : 'Textos do anúncio de Natal atualizados!'
    );
    setEditingNatal(false);
  };

  const handleResetNatalText = () => {
    setNatalDraft({ ...DEFAULT_FESTIVE_TEXT });
    setNatalError('');
    onUpdateSettings({ festiveText: { ...DEFAULT_FESTIVE_TEXT } });
    onToast?.('Texto original de Natal restaurado.');
  };

  const resetForm = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setPhotoStatus('');
    setFormError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePhotoFile = async (file) => {
    if (!file) return;
    setFormError('');
    setPhotoStatus('');
    setUploadingPhoto(true);
    try {
      const res = await uploadLocalAnnouncementImage(file);
      setDraft((prev) => ({ ...prev, imageUrl: res.url }));
      const kb = Math.max(1, Math.round(res.sizeBytes / 1024));
      setPhotoStatus(
        res.source === 'storage'
          ? `Foto carregada (${kb} KB)`
          : `Foto otimizada do dispositivo (${kb} KB)`
      );
    } catch (err) {
      setFormError(err?.message || 'Não foi possível carregar a foto do anúncio.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveAd = ({ activateNow = true } = {}) => {
    if (uploadingPhoto) return;
    setFormError('');

    const title = draft.title.trim();
    const message = draft.message.trim();
    const imageUrl = draft.imageUrl.trim();
    const tag = draft.tag.trim();
    const footerNote = draft.footerNote.trim();

    if (!title && !message && !imageUrl) {
      setFormError('Adicione uma foto ou escreva pelo menos um título ou mensagem para o anúncio.');
      return;
    }

    const adId = editingId || `ad-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextAd = {
      id: adId,
      tag,
      title,
      message,
      imageUrl,
      footerNote,
      createdAt: editingId
        ? announcements.find((a) => a.id === editingId)?.createdAt || Date.now()
        : Date.now(),
    };

    const nextList = editingId
      ? announcements.map((a) => (a.id === editingId ? nextAd : a))
      : [nextAd, ...announcements];

    onUpdateSettings({
      announcements: nextList,
      ...(activateNow ? { activeAnnouncementId: adId, showFestiveSlide: true } : {}),
    });

    if (activateNow) {
      onToast?.('Anúncio guardado e ativado nas TVs!');
    } else {
      onToast?.(editingId ? 'Anúncio atualizado!' : 'Anúncio guardado na lista!');
    }
    resetForm();
  };

  const handleStartEdit = (ad) => {
    setEditingId(ad.id);
    setDraft({
      tag: ad.tag || '',
      title: ad.title || '',
      message: ad.message || '',
      imageUrl: ad.imageUrl || '',
      footerNote: ad.footerNote || '',
    });
    setPhotoStatus('');
    setFormError('');
  };

  const handleDeleteAd = (ad) => {
    const confirmed = window.confirm(
      `Remover o anúncio "${ad.title || ad.tag || 'Sem título'}"?`
    );
    if (!confirmed) return;

    const remaining = announcements.filter((a) => a.id !== ad.id);
    onUpdateSettings({
      announcements: remaining,
      ...(activeId === ad.id ? { activeAnnouncementId: 'natal' } : {}),
    });
    if (editingId === ad.id) resetForm();
    onToast?.('Anúncio removido.');
  };

  return (
    <div className="space-y-5">
      {/* 1. Estado do Poste de Anúncio nas TVs */}
      <section className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-[#191f1b] p-5 lg:flex-row lg:items-center lg:justify-between">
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
              <span>{syncStatus === 'connected' ? 'Sincronização em Direto' : 'Sincronização Local'}</span>
            </span>
            {peerCount > 0 && (
              <span className="rounded-full border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-300">
                {peerCount} {peerCount === 1 ? 'TV ligada' : 'TVs ligadas'}
              </span>
            )}
          </div>

          <h2 className="mt-2.5 text-base font-extrabold text-stone-50">
            Poste ativo no final da rotação:{' '}
            <span className="text-amber-300">
              {activeCustomAd ? activeCustomAd.title || activeCustomAd.tag || 'Anúncio Personalizado' : 'Cartão Boas Festas (Natal)'}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-stone-400">
            Por enquanto o cartão de Natal pode permanecer ativo, e pode criar ou alternar para qualquer anúncio com foto e mensagem abaixo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-700 bg-stone-900/80 px-3.5 py-2 text-xs font-bold text-stone-200 transition hover:border-amber-400/50">
            <input
              type="checkbox"
              checked={showPostEnabled}
              onChange={(e) => onUpdateSettings({ showFestiveSlide: e.target.checked })}
              className="h-4 w-4 accent-amber-400"
            />
            <span>Exibir nas TVs</span>
          </label>

          <button
            type="button"
            onClick={() => onPreviewActiveAd?.(activeId)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-stone-950 shadow-md transition hover:bg-amber-300"
          >
            <Tv className="h-4 w-4" />
            <span>Mostrar Agora nas TVs</span>
          </button>
        </div>
      </section>

      {/* 2. Formulário Criar / Editar Anúncio */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
            <Megaphone className="h-4 w-4" />
            <span>{editingId ? 'Editar Anúncio' : 'Criar Novo Anúncio para a TV'}</span>
          </span>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-700 px-2.5 py-1 text-xs font-semibold text-stone-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancelar edição</span>
            </button>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Coluna Esquerda: Foto do Anúncio */}
          <div className="space-y-2.5 lg:col-span-5">
            <span className="block text-xs font-bold text-stone-300">
              Fotografia ou Cartaz do Anúncio
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handlePhotoFile(file);
              }}
              className="hidden"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) handlePhotoFile(file);
              }}
              className={`rounded-2xl border-2 border-dashed p-4 text-center transition ${
                isDragOver
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-stone-700 bg-stone-900/60 hover:border-stone-500'
              }`}
            >
              {draft.imageUrl ? (
                <div className="space-y-3">
                  <img
                    src={draft.imageUrl}
                    alt="Pré-visualização do anúncio"
                    className="mx-auto max-h-48 w-full rounded-xl object-contain bg-black/40"
                  />
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-600 bg-stone-800 px-3 py-1.5 text-xs font-bold text-stone-100 hover:border-amber-400"
                    >
                      <Upload className="h-3.5 w-3.5 text-amber-400" />
                      <span>Trocar Foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, imageUrl: '' }));
                        setPhotoStatus('');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remover</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 py-5 text-stone-300"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
                  ) : (
                    <ImageIcon className="h-8 w-8 text-amber-400" />
                  )}
                  <span className="text-xs font-extrabold text-stone-100">
                    {uploadingPhoto
                      ? 'A otimizar imagem...'
                      : 'Clique aqui ou arraste uma foto do dispositivo'}
                  </span>
                  <span className="text-[11px] text-stone-400">
                    Pode usar uma foto de prato, evento ou cartaz promocional
                  </span>
                </button>
              )}
            </div>

            <p className="text-[11px] leading-relaxed text-stone-400">
              <span className="font-semibold text-stone-300">Resolução recomendada:</span>{' '}
              1200 × 675 px (16:9 cartaz inteiro) ou 1200 × 900 px / 1000 × 1000 px (com texto ao lado).{' '}
              <span className="font-semibold text-stone-300">Formatos aceites:</span>{' '}
              JPG, PNG, WebP, HEIC, AVIF, GIF ou BMP (máx. 15 MB).
            </p>

            {photoStatus && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{photoStatus}</span>
              </p>
            )}

            <input
              type="text"
              value={draft.imageUrl.startsWith('data:image/') ? '' : draft.imageUrl}
              onChange={(e) => {
                setPhotoStatus('');
                setDraft((prev) => ({ ...prev, imageUrl: e.target.value }));
              }}
              placeholder={
                draft.imageUrl.startsWith('data:image/')
                  ? 'Foto local carregada no formulário'
                  : 'Ou cole um URL de imagem (opcional)'
              }
              className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-xs text-stone-200 placeholder:text-stone-500 outline-none focus:border-amber-400"
            />
          </div>

          {/* Coluna Direita: Texto do Anúncio */}
          <div className="space-y-3.5 lg:col-span-7">
            <div>
              <span className="mb-1.5 block text-xs font-bold text-stone-300">
                Etiqueta / Selo (opcional)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {TAG_SUGGESTIONS.map((tagOpt) => (
                  <button
                    key={tagOpt}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, tag: tagOpt }))}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                      draft.tag === tagOpt
                        ? 'border-amber-400 bg-amber-400 text-stone-950'
                        : 'border-stone-700 bg-stone-900 text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    {tagOpt}
                  </button>
                ))}
                <input
                  type="text"
                  value={draft.tag}
                  onChange={(e) => setDraft((prev) => ({ ...prev, tag: e.target.value }))}
                  placeholder="Outra etiqueta..."
                  className="w-32 rounded-full border border-stone-700 bg-stone-900/80 px-3 py-1 text-[11px] text-stone-100 placeholder:text-stone-500 outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ad-title-input" className="mb-1 block text-xs font-bold text-stone-300">
                Título do Anúncio
              </label>
              <input
                id="ad-title-input"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Ex: Especial de Fim de Semana ou Música ao Vivo"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3.5 py-2.5 text-sm font-semibold text-stone-100 placeholder:text-stone-500 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label htmlFor="ad-message-input" className="mb-1 block text-xs font-bold text-stone-300">
                Mensagem / Descrição
              </label>
              <textarea
                id="ad-message-input"
                rows={4}
                value={draft.message}
                onChange={(e) => setDraft((prev) => ({ ...prev, message: e.target.value }))}
                placeholder="Escreva aqui o texto que vai aparecer junto da fotografia nas telas..."
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label htmlFor="ad-footer-input" className="mb-1 block text-xs font-bold text-stone-300">
                Nota de rodapé (opcional)
              </label>
              <input
                id="ad-footer-input"
                type="text"
                value={draft.footerNote}
                onChange={(e) => setDraft((prev) => ({ ...prev, footerNote: e.target.value }))}
                placeholder="Ex: Todos os sábados das 19h às 22h · Reservas no balcão"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3.5 py-2 text-xs text-stone-200 placeholder:text-stone-500 outline-none focus:border-amber-400"
              />
            </div>

            {formError && <p className="text-xs font-semibold text-red-300">{formError}</p>}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => handleSaveAd({ activateNow: true })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-stone-950 shadow-md transition hover:bg-amber-300 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingId ? 'Guardar e Ativar nas TVs' : 'Criar e Ativar nas TVs'}</span>
              </button>

              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => handleSaveAd({ activateNow: false })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900/80 px-4 py-2.5 text-xs font-bold text-stone-200 transition hover:border-amber-400/50 hover:text-amber-300 disabled:opacity-60"
              >
                <span>{editingId ? 'Guardar Alterações' : 'Guardar na Lista'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Biblioteca de Postes (Natal + Anúncios Criados) */}
      <section className="rounded-2xl border border-stone-800 bg-[#191f1b] p-5">
        <span className="mb-3 block text-xs font-extrabold uppercase tracking-widest text-amber-400">
          Escolher Poste em Exibição ({announcements.length + 1})
        </span>

        <div className="grid gap-3 md:grid-cols-2">
          {/* Cartão Padrão de Natal */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
              activeId === 'natal'
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-stone-800 bg-stone-900/60'
            }`}
          >
            <div className="flex items-start gap-3">
              <img
                src="/images/natal-boas-festas.jpg"
                alt="Cartão Boas Festas"
                className="h-16 w-24 shrink-0 rounded-xl border border-white/10 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-600/25 px-2 py-0.5 text-[10px] font-bold uppercase text-red-200">
                    <Sparkles className="h-2.5 w-2.5" />
                    Padrão Natal
                  </span>
                  {activeId === 'natal' && (
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-stone-950">
                      Ativo nas TVs
                    </span>
                  )}
                </div>
                <h3 className="mt-1 truncate text-sm font-extrabold text-white">
                  {currentFestiveText.headline || 'Cartão Boas Festas'}
                  {currentFestiveText.subtitle ? ` ${currentFestiveText.subtitle}` : ''}
                </h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-stone-400">
                  {currentFestiveText.message || 'Cena natalícia animada com luzes e neve.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeId !== 'natal' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ activeAnnouncementId: 'natal', showFestiveSlide: true });
                    onToast?.('Poste de Natal selecionado para as TVs!');
                  }}
                  className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
                >
                  Ativar Natal
                </button>
              )}
              <button
                type="button"
                onClick={() => onPreviewActiveAd?.('natal')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-600/20 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-600/35"
              >
                <Tv className="h-3.5 w-3.5" />
                <span>Mostrar Agora</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNatalError('');
                  setEditingNatal((v) => !v);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-bold text-stone-200 transition hover:border-amber-400/50 hover:text-amber-300"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{editingNatal ? 'Fechar Editor' : 'Editar Texto'}</span>
              </button>
            </div>
          </div>

          {/* Anúncios Personalizados */}
          {announcements.map((ad) => {
            const isActive = activeId === ad.id;
            return (
              <div
                key={ad.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                  isActive
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-stone-800 bg-stone-900/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  {ad.imageUrl ? (
                    <img
                      src={ad.imageUrl}
                      alt={ad.title || 'Anúncio'}
                      className="h-16 w-24 shrink-0 rounded-xl border border-white/10 bg-black/40 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl border border-stone-700 bg-stone-800 text-amber-400">
                      <Megaphone className="h-6 w-6" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ad.tag && (
                        <span className="rounded-full bg-stone-800 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                          {ad.tag}
                        </span>
                      )}
                      {isActive && (
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-stone-950">
                          Ativo nas TVs
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 truncate text-sm font-extrabold text-white">
                      {ad.title || 'Anúncio Visual'}
                    </h3>
                    {ad.message && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-stone-400">
                        {ad.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ activeAnnouncementId: ad.id, showFestiveSlide: true });
                        onToast?.(`Anúncio "${ad.title || ad.tag || 'Personalizado'}" ativado nas TVs!`);
                      }}
                      className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
                    >
                      Ativar nas TVs
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onPreviewActiveAd?.(ad.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-bold text-stone-200 hover:border-amber-400/50 hover:text-amber-300"
                  >
                    <Tv className="h-3.5 w-3.5" />
                    <span>Mostrar Agora</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(ad)}
                    aria-label={`Editar ${ad.title || 'anúncio'}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-300 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAd(ad)}
                    aria-label={`Remover ${ad.title || 'anúncio'}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Editor Inline de Textos do Anúncio de Natal */}
        {editingNatal && (
          <div className="mt-4 rounded-2xl border border-red-500/35 bg-gradient-to-br from-[#261113] to-[#171212] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                  Editar Textos do Anúncio de Natal
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetNatalText}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs font-semibold text-stone-300 hover:border-amber-400/50 hover:text-amber-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Repor Original</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNatal(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs font-semibold text-stone-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Fechar</span>
                </button>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="natal-headline" className="mb-1 block text-xs font-bold text-stone-200">
                  Título Principal
                </label>
                <input
                  id="natal-headline"
                  type="text"
                  value={natalDraft.headline}
                  onChange={(e) => {
                    setNatalError('');
                    setNatalDraft((prev) => ({ ...prev, headline: e.target.value }));
                  }}
                  placeholder="Feliz Natal"
                  className="w-full rounded-xl border border-stone-700 bg-black/45 px-3.5 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label htmlFor="natal-subtitle" className="mb-1 block text-xs font-bold text-stone-200">
                  Subtítulo
                </label>
                <input
                  id="natal-subtitle"
                  type="text"
                  value={natalDraft.subtitle}
                  onChange={(e) => {
                    setNatalError('');
                    setNatalDraft((prev) => ({ ...prev, subtitle: e.target.value }));
                  }}
                  placeholder="& Boas Festas"
                  className="w-full rounded-xl border border-stone-700 bg-black/45 px-3.5 py-2 text-sm font-semibold text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="natal-message" className="mb-1 block text-xs font-bold text-stone-200">
                  Mensagem / Convite
                </label>
                <textarea
                  id="natal-message"
                  rows={3}
                  value={natalDraft.message}
                  onChange={(e) => {
                    setNatalError('');
                    setNatalDraft((prev) => ({ ...prev, message: e.target.value }));
                  }}
                  placeholder="Mensagem exibida no ecrã de Natal..."
                  className="w-full rounded-xl border border-stone-700 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label htmlFor="natal-signature" className="mb-1 block text-xs font-bold text-stone-200">
                  Assinatura
                </label>
                <input
                  id="natal-signature"
                  type="text"
                  value={natalDraft.signature}
                  onChange={(e) =>
                    setNatalDraft((prev) => ({ ...prev, signature: e.target.value }))
                  }
                  placeholder="Com carinho, 4E&F, Lda"
                  className="w-full rounded-xl border border-stone-700 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label htmlFor="natal-hours" className="mb-1 block text-xs font-bold text-stone-200">
                  Horário / Nota inferior
                </label>
                <input
                  id="natal-hours"
                  type="text"
                  value={natalDraft.hours}
                  onChange={(e) =>
                    setNatalDraft((prev) => ({ ...prev, hours: e.target.value }))
                  }
                  placeholder="Esperamos por si todos os dias das 08h às 22h"
                  className="w-full rounded-xl border border-stone-700 bg-black/45 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {natalError && <p className="mt-2.5 text-xs font-semibold text-red-300">{natalError}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveNatalText({ activateNow: true })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-stone-950 shadow-md transition hover:bg-amber-300"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Guardar e Ativar nas TVs</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveNatalText({ activateNow: false })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-bold text-stone-200 hover:border-amber-400/50 hover:text-amber-300"
              >
                <span>Guardar Alterações</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
