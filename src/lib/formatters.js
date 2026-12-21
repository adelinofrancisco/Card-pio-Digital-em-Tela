/**
 * Utilitários de formatação, URLs e contacto da 4E&F, Lda
 */

/* global __LAN_IP__ */

export const RESTAURANT_INFO = {
  name: '4E&F, Lda',
  shortName: '4E&F, Lda',
  location: 'Lubango-Arimba em direção às Bombas de Combustível',
  hours: 'Aberto das 08h - 22h',
  phoneDisplay: '+244 922 191 081 e 976 280 662',
  whatsappNumber: '244922191081',
  socialHandle: '4E&F, Lda',
};

export const MENU_CATEGORIES = [
  'Pratos Principais',
  'Pequeno Almoço',
  'Aperitivos',
  'Bebidas',
  'Café & Chás',
  'Sumos Naturais',
  'Sobremesas',
  'Diversos',
];

/**
 * Formata um valor numérico em Kwanzas (Angola)
 * Ex: 1500 -> "1.500,00 KZ"
 */
export function formatKwanza(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0,00 KZ';

  const fixed = num.toFixed(2);
  const [integerPart, decimalPart] = fixed.split('.');
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${formattedInteger},${decimalPart} KZ`;
}

/**
 * Separa o preço em partes para destaque tipográfico em ecrãs de TV
 * Ex: 7000 -> { integer: '7.000', decimal: ',00', currency: 'KZ' }
 */
export function splitKwanzaParts(value) {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return { integer: '0', decimal: ',00', currency: 'KZ' };
  }

  const fixed = num.toFixed(2);
  const [integerPart, decimalPart] = fixed.split('.');
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return {
    integer: formattedInteger,
    decimal: `,${decimalPart}`,
    currency: 'KZ',
  };
}

function isDockerOrLocalHostname(hostname) {
  if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
  return /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname);
}

/**
 * Resolve o endereço público (com IP da rede local em dev) para QR Codes
 */
export function getPublicAppUrl(path = '') {
  const cleanPath = path ? (path.startsWith('/') ? path : `/${path}`) : '';
  const envUrl = import.meta.env?.VITE_PUBLIC_MENU_URL;
  if (envUrl && envUrl.trim()) {
    return `${envUrl.trim().replace(/\/$/, '')}${cleanPath}`;
  }

  if (typeof window === 'undefined') return cleanPath || '/';

  const { protocol, hostname, port, origin } = window.location;
  const detectedLanIp = typeof __LAN_IP__ !== 'undefined' ? __LAN_IP__ : '';

  if (isDockerOrLocalHostname(hostname) && detectedLanIp) {
    return `${protocol}//${detectedLanIp}${port ? `:${port}` : ''}${cleanPath}`;
  }

  return `${origin}${cleanPath}`;
}

export function getDetectedLanIp() {
  return typeof __LAN_IP__ !== 'undefined' ? __LAN_IP__ : '';
}

/**
 * Gera um link de WhatsApp pré-preenchido para encomendas
 */
export function getWhatsAppUrl(itemName = null, itemPrice = null) {
  const base = `https://wa.me/${RESTAURANT_INFO.whatsappNumber}`;
  const message = itemName
    ? `Olá 4E&F, Lda! Gostaria de encomendar: ${itemName} (${formatKwanza(itemPrice)}).`
    : 'Olá 4E&F, Lda! Gostaria de fazer uma encomenda a partir do Menu Digital.';

  return `${base}?text=${encodeURIComponent(message)}`;
}
