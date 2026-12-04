import { useEffect } from 'react';

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | LightKPR` : 'LightKPR: split a secret between people you trust';
  }, [title]);
}
