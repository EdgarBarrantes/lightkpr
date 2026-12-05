import { useEffect } from 'react';

import { BREAKGLASS as breakglass } from './brand';

export function useTitle(title: string) {
  useEffect(() => {
    const brand = breakglass ? 'Break Glass' : 'LightKPR';
    document.title = title
      ? `${title} | ${brand}`
      : breakglass
        ? 'Break Glass: emergency access kits for small teams'
        : 'LightKPR: split a secret between people you trust';
  }, [title]);
}
