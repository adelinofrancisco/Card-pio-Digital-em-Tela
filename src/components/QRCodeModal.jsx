import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, LayoutList, QrCode, Tv, Wifi, X } from 'lucide-react';
import { getDetectedLanIp, getPublicAppUrl, RESTAURANT_INFO } from '../lib/formatters';

export default function QRCodeModal({ isOpen, onClose }) {
  const qrContainerRef = useRef(null);
  const [targetRoute, setTargetRoute] = useState('/lista'); // '/lista' | '/'
  const [menuUrl, setMenuUrl] = useState(() => getPublicAppUrl('/lista'));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMenuUrl(getPublicAppUrl(targetRoute));
    }
  }, [isOpen, targetRoute]);

  if (!isOpen) return null;

  const detectedLanIp = getDetectedLanIp();
  const isLocalNetworkUrl =
    menuUrl.includes('192.168.') ||
    menuUrl.includes('10.') ||
    (detectedLanIp && menuUrl.includes(detectedLanIp));

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback silencioso caso o navegador bloqueie clipboard
    }
  };

  /**
   * Gera um cartão PNG de alta qualidade pronto para impressão nas mesas
   */
  const handleDownloadPng = () => {
    const qrCanvas = qrContainerRef.current?.querySelector('canvas');
    if (!qrCanvas) return;

    const width = 900;
    const height = 1150;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d');

    // Fundo bordeaux quente gastronómico
    ctx.fillStyle = '#1f0b09';
    ctx.fillRect(0, 0, width, height);

    // Moldura dourada açafrão
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 8;
    ctx.strokeRect(32, 32, width - 64, height - 64);

    // Selo superior vermelho paprika
    ctx.fillStyle = '#E5383B';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 190, 78, 380, 52, 26);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      targetRoute === '/' ? 'MENU CARROSSEL • QR CODE' : 'MENU DIGITAL • QR CODE',
      width / 2,
      112
    );

    // Título do restaurante
    ctx.fillStyle = '#FFF8F0';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText(RESTAURANT_INFO.name, width / 2, 200);

    ctx.fillStyle = '#FBBF24';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('Aponte a câmara para ver o Prato do Dia e o Cardápio', width / 2, 248);

    // Caixa branca de alto contraste para o QR Code
    const boxSize = 540;
    const boxX = (width - boxSize) / 2;
    const boxY = 290;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxSize, boxSize, 28);
    ctx.fill();

    const padding = 42;
    ctx.drawImage(
      qrCanvas,
      boxX + padding,
      boxY + padding,
      boxSize - padding * 2,
      boxSize - padding * 2
    );

    // Rodapé informativo
    ctx.fillStyle = '#F5E6D3';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(RESTAURANT_INFO.location, width / 2, 910, width - 110);

    ctx.fillStyle = '#D6B8A3';
    ctx.font = '500 22px sans-serif';
    ctx.fillText(
      `${RESTAURANT_INFO.hours}  •  WhatsApp: ${RESTAURANT_INFO.phoneDisplay}`,
      width / 2,
      955
    );

    ctx.fillStyle = '#FBBF24';
    ctx.font = '600 20px monospace';
    ctx.fillText(menuUrl, width / 2, 1020);

    const link = document.createElement('a');
    link.download = 'qrcode-menu-4ef-lda.png';
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-amber-500/30 bg-[#1e0b0a] shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-amber-500/20 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#E5383B] to-[#F59E0B] text-white">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 id="qr-modal-title" className="text-base font-bold text-stone-50">
                QR Code das Mesas
              </h2>
              <p className="text-xs text-stone-400">
                Pronto para imprimir e testar no telemóvel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-stone-400 transition hover:bg-white/10 hover:text-stone-100"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cartão de pré-visualização */}
        <div className="p-6 text-center">
          {/* Seletor de destino do QR Code */}
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/25 p-1">
            <button
              type="button"
              onClick={() => setTargetRoute('/lista')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                targetRoute === '/lista'
                  ? 'bg-gradient-to-r from-[#E5383B] to-[#F59E0B] text-white shadow'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>Menu Lista (Mesas)</span>
            </button>
            <button
              type="button"
              onClick={() => setTargetRoute('/')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                targetRoute === '/'
                  ? 'bg-gradient-to-r from-[#E5383B] to-[#F59E0B] text-white shadow'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <Tv className="h-3.5 w-3.5" />
              <span>Carrossel TV</span>
            </button>
          </div>

          <div className="mx-auto rounded-2xl border border-amber-500/35 bg-[#160706] p-5">
            <span className="inline-block rounded-full bg-[#E5383B] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
              {targetRoute === '/' ? 'Menu Carrossel' : 'Menu Digital'}
            </span>
            <p className="mt-2 font-script text-3xl font-bold text-stone-100">
              {RESTAURANT_INFO.shortName}
            </p>
            <p className="mb-4 text-xs text-amber-400/95">
              Aponte a câmara para ver o cardápio
            </p>

            <div
              ref={qrContainerRef}
              className="mx-auto inline-block rounded-2xl bg-white p-4 shadow-lg"
            >
              <QRCodeCanvas
                value={menuUrl || window.location.origin}
                size={210}
                bgColor="#ffffff"
                fgColor="#1f0b09"
                level="H"
              />
            </div>

            {isLocalNetworkUrl && (
              <div className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
                <Wifi className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Endereço da rede local Wi-Fi — ligue o telemóvel à mesma rede para abrir.
                </span>
              </div>
            )}

            {/* Campo editável do endereço do QR Code */}
            <div className="mt-3 text-left">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Endereço apontado pelo QR Code
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-stone-800 bg-black/35 px-3 py-1.5">
                <input
                  type="url"
                  value={menuUrl}
                  onChange={(e) => setMenuUrl(e.target.value)}
                  className="w-full bg-transparent font-mono text-xs text-stone-200 outline-none"
                  placeholder="http://192.168.0.119:5173/lista"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="shrink-0 rounded-lg p-1.5 text-amber-400 transition hover:bg-white/10"
                  title="Copiar link"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E5383B] to-[#F59E0B] px-5 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            <span>Descarregar PNG para Impressão</span>
          </button>
        </div>
      </div>
    </div>
  );
}
