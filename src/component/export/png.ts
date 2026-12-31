/** Paints an SVG string on a canvas. */
import type { NodeSize } from '../../core/types';

/** Rejects when the browser cannot decode the image or hold the canvas. */
export async function svgToPng(svg: string, size: NodeSize): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('The SVG could not be decoded.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(size.width);
    canvas.height = Math.floor(size.height);
    const context = canvas.getContext('2d');
    if (!context || canvas.width < 1 || canvas.height < 1) throw new Error('No usable canvas.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('The canvas is too large.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
