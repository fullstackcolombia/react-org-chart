/** Photo of a node, with its initials when there is none or it fails to load. */
import { useEffect, useRef, useState } from 'react';
import { getInitials } from '../../core/initials';

export function Avatar({ name, image }: { name: string; image?: string }) {
  const [failed, setFailed] = useState<string>();
  const ref = useRef<HTMLImageElement>(null);

  // A server-rendered image can fail before hydration, when `onError` is not attached yet.
  useEffect(() => {
    const img = ref.current;
    let active = true;
    if (image && img?.complete && img.naturalWidth === 0) {
      img.decode?.().catch(() => {
        if (active) setFailed(image);
      });
    }
    return () => {
      active = false;
    };
  }, [image]);

  return (
    <span className="roc-avatar" aria-hidden="true">
      {image && image !== failed ? (
        <img ref={ref} src={image} alt="" draggable={false} onError={() => setFailed(image)} />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
