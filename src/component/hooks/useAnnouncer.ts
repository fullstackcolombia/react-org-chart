/** Text of the polite live region. `key` changes so that a repeated text is read again. */
import { useCallback, useState } from 'react';

export function useAnnouncer() {
  const [message, setMessage] = useState({ text: '', key: 0 });
  const announce = useCallback(
    (text: string) => setMessage(({ key }) => ({ text, key: key + 1 })),
    [],
  );
  return { message, announce };
}
