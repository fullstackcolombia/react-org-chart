/** Downloads the photos of an export as data URLs, a few at a time (OC-11). */

const PARALLEL = 6;
const TIMEOUT = 8000;

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function loadPhoto(url: string): Promise<string | null> {
  if (url.startsWith('data:image/')) return url;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const blob = response.ok ? await response.blob() : null;
    return blob?.type.startsWith('image/') ? await toDataUrl(blob) : null;
  } catch {
    // CORS, network or time out: the card falls back to initials.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Data URL per url; the ones that cannot be read are left out. */
export async function loadPhotos(urls: Iterable<string>): Promise<Map<string, string>> {
  const queue = [...new Set(urls)];
  const result = new Map<string, string>();
  const worker = async () => {
    for (let url = queue.pop(); url !== undefined; url = queue.pop()) {
      const data = await loadPhoto(url);
      if (data) result.set(url, data);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return result;
}
