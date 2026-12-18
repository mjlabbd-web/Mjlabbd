import type { SiteSettings } from '../types/studio';

export function buildWhatsAppHref(settings: SiteSettings, customMessage?: string): string {
  const base = (settings.whatsappUrl || 'https://wa.me/8801700000000').trim();
  const message = (customMessage || settings.whatsappPrefill || '').trim();
  if (!message) {
    return base;
  }
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}text=${encodeURIComponent(message)}`;
}

export function normalizeWhatsAppInput(input: string): {
  whatsappNumber: string;
  whatsappUrl: string;
  isValid: boolean;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { whatsappNumber: '', whatsappUrl: '', isValid: false };
  }

  // Handle full WhatsApp links
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    const normalized = trimmed.replace(/^http:\/\//i, 'https://');
    const validLink = /^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/.+$/.test(
      normalized,
    );
    const digitsMatch = normalized.match(/\d{6,18}/);
    const extractedNum = digitsMatch ? digitsMatch[0] : '8801700000000';
    return {
      whatsappNumber: extractedNum,
      whatsappUrl: normalized.slice(0, 300),
      isValid: validLink && normalized.length <= 300,
    };
  }

  // Handle phone number input
  const digitsOnly = trimmed.replace(/[^\d]/g, '');
  if (digitsOnly.length < 6 || digitsOnly.length > 20) {
    return { whatsappNumber: trimmed, whatsappUrl: '', isValid: false };
  }

  return {
    whatsappNumber: digitsOnly,
    whatsappUrl: `https://wa.me/${digitsOnly}`,
    isValid: true,
  };
}

export function compressImageToWebP(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxWidth = 880;
        const maxHeight = 560;
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const targetW = Math.max(1, Math.round(img.width * ratio));
        const targetH = Math.max(1, Math.round(img.height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let quality = 0.8;
        let dataUrl = canvas.toDataURL('image/webp', quality);
        while (dataUrl.length > 180000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/webp', quality);
        }

        if (dataUrl.length > 195000) {
          reject(new Error('Image is still too large after compression. Please choose a smaller screenshot.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
