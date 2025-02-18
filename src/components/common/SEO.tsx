import React, { useEffect } from 'react';
import { generateMeta, injectMetaTags } from '../../utils/meta';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: string;
  noindex?: boolean;
}

export function SEO(props: SEOProps) {
  useEffect(() => {
    const meta = generateMeta(props);
    injectMetaTags(document, meta);
  }, [props]);

  return null;
} 