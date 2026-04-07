// Generate unique local ID for offline orders
export function generateLocalId(): string {
  return `local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// Validate barcode format (SP + date + sequence)
export function isValidBarcode(barcode: string): boolean {
  return /^SP\d{8}\d{3,}$/.test(barcode);
}

// Validate order number format (XS + date + sequence)
export function isValidOrderNo(orderNo: string): boolean {
  return /^XS\d{8}\d{3,}$/.test(orderNo);
}

// Validate URL format
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Normalize URL (remove trailing slash)
export function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '');
}
