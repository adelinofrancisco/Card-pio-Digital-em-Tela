import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_BUCKET = 'menu-images';
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB limite de leitura do ficheiro original
const ACCEPTED_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif)$/i;

function canvasSupportsWebp() {
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    return probe.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function loadBitmapOrImage(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file)
      .then((bitmap) => ({
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close?.(),
      }))
      .catch(() => loadHtmlImage(file));
  }
  return loadHtmlImage(file);
}

function loadHtmlImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível ler este ficheiro de imagem.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Falha ao converter a imagem selecionada.'));
        }
      },
      mimeType,
      quality
    );
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Não foi possível codificar a imagem.'));
    reader.readAsDataURL(blob);
  });
}

async function encodeImageWithLimit(source, maxDim, mimeType, quality) {
  const longest = Math.max(source.width || 1, source.height || 1);
  const scale = Math.min(1, maxDim / longest);
  const targetWidth = Math.max(1, Math.round(source.width * scale));
  const targetHeight = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('O navegador não suporta processamento de imagem.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  source.draw(ctx, targetWidth, targetHeight);

  const blob = await canvasToBlob(canvas, mimeType, quality);
  return { blob, width: targetWidth, height: targetHeight };
}

/**
 * Redimensiona e comprime uma foto local para carregamento rápido nas TVs e telemóveis.
 */
export async function compressLocalDishImage(
  file,
  { maxDim = 900, fallbackMaxDim = 720, maxFallbackBytes = 280 * 1024 } = {}
) {
  if (!file) {
    throw new Error('Nenhum ficheiro selecionado.');
  }

  const isImageMime = Boolean(file.type && file.type.startsWith('image/'));
  const isImageName = Boolean(file.name && ACCEPTED_EXT_REGEX.test(file.name));
  if (!isImageMime && !isImageName) {
    throw new Error('Selecione um ficheiro de imagem válido (JPG, PNG ou WebP).');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('A imagem é demasiado grande (máximo 15 MB).');
  }

  const useWebp = canvasSupportsWebp();
  const mimeType = useWebp ? 'image/webp' : 'image/jpeg';
  const ext = useWebp ? 'webp' : 'jpg';

  const source = await loadBitmapOrImage(file);
  try {
    let encoded = await encodeImageWithLimit(source, maxDim, mimeType, 0.82);
    if (encoded.blob.size > maxFallbackBytes) {
      encoded = await encodeImageWithLimit(source, fallbackMaxDim, mimeType, 0.72);
    }
    if (encoded.blob.size > maxFallbackBytes) {
      encoded = await encodeImageWithLimit(
        source,
        Math.min(fallbackMaxDim, 640),
        mimeType,
        0.58
      );
    }
    const dataUrl = await blobToDataUrl(encoded.blob);
    return {
      blob: encoded.blob,
      dataUrl,
      mimeType,
      ext,
      width: encoded.width,
      height: encoded.height,
    };
  } finally {
    source.cleanup?.();
  }
}

async function uploadLocalImageWithOptions(
  file,
  { folder = 'menu-items', maxDim = 900, fallbackMaxDim = 720, maxFallbackBytes = 280 * 1024 } = {}
) {
  const processed = await compressLocalDishImage(file, {
    maxDim,
    fallbackMaxDim,
    maxFallbackBytes,
  });

  if (isSupabaseConfigured && supabase) {
    try {
      const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${processed.ext}`;
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, processed.blob, {
          contentType: processed.mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (!uploadError) {
        const { data: publicData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(filePath);
        if (publicData?.publicUrl) {
          return {
            url: publicData.publicUrl,
            source: 'storage',
            sizeBytes: processed.blob.size,
          };
        }
      }
    } catch {
      // Fallback silencioso para Data URL comprimido caso Storage ainda não tenha bucket configurado
    }
  }

  return {
    url: processed.dataUrl,
    source: 'inline',
    sizeBytes: processed.blob.size,
  };
}

/**
 * Carrega uma foto escolhida do dispositivo:
 * 1) Tenta enviar para o bucket `menu-images` no Supabase Storage quando configurado;
 * 2) Caso o bucket ainda não exista (ou em Modo Demonstração), usa a imagem otimizada inline (`data:image/...`).
 */
export async function uploadLocalDishImage(file) {
  return uploadLocalImageWithOptions(file, {
    folder: 'menu-items',
    maxDim: 900,
    fallbackMaxDim: 720,
    maxFallbackBytes: 280 * 1024,
  });
}

/**
 * Carrega uma foto para anúncios de TV, mantendo tamanho compacto caso fique sincronizada inline.
 */
export async function uploadLocalAnnouncementImage(file) {
  return uploadLocalImageWithOptions(file, {
    folder: 'announcements',
    maxDim: 1200,
    fallbackMaxDim: 720,
    maxFallbackBytes: 150 * 1024,
  });
}
