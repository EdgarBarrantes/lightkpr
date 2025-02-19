const DEFAULT_TITLE = 'LightKPR - Secure Secret Sharing Platform for Critical Data';
const DEFAULT_DESCRIPTION = 'Split your sensitive information into secure shares using military-grade encryption. Perfect for digital assets, passwords, and legal documents. Distribute to trusted parties and recover only when needed.';
const DEFAULT_KEYWORDS = ['secret sharing', 'encryption', 'security', 'cryptography', 'shamir secret sharing', 'digital assets', 'password management', 'secure storage'];

// Get the full URL for assets
const getAssetUrl = (path: string) => {
  const baseUrl = import.meta.env.VITE_APP_URL || 
    (typeof window !== 'undefined' ? window.location.origin : 'https://lightkpr.vercel.app');
  
  // Ensure path starts with a slash
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
};

export const defaultMeta: PageMeta = {
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  keywords: DEFAULT_KEYWORDS,
  image: getAssetUrl('/og-image.png'),
  type: 'website',
  meta: [
    {
      name: 'application-name',
      content: 'LightKPR'
    },
    {
      name: 'apple-mobile-web-app-title',
      content: 'LightKPR'
    },
    {
      name: 'theme-color',
      content: '#4F46E5'
    },
    {
      name: 'msapplication-TileColor',
      content: '#4F46E5'
    },
    {
      property: 'og:site_name',
      content: 'LightKPR'
    }
  ]
};

export const generateMeta = (pageMeta: Partial<PageMeta>): PageMeta => {
  const meta: PageMeta = {
    ...defaultMeta,
    ...pageMeta,
    meta: [
      ...(defaultMeta.meta || []),
      ...(pageMeta.meta || [])
    ]
  };

  // Ensure title is properly formatted
  if (meta.title !== DEFAULT_TITLE) {
    meta.title = `${meta.title} | ${DEFAULT_TITLE}`;
  }

  // Add Open Graph and Twitter meta tags
  const socialMeta: MetaTag[] = [
    { property: 'og:title', content: meta.title },
    { property: 'og:description', content: meta.description },
    { property: 'og:type', content: meta.type || 'website' },
    { property: 'og:image', content: meta.image || defaultMeta.image || getAssetUrl('/og-image.png') },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: meta.title },
    { name: 'twitter:description', content: meta.description },
    { name: 'twitter:image', content: meta.image || defaultMeta.image || getAssetUrl('/og-image.png') }
  ];

  // Add keywords if provided
  if (meta.keywords?.length) {
    socialMeta.push({ name: 'keywords', content: meta.keywords.join(', ') });
  }

  // Add noindex if specified
  if (meta.noindex) {
    socialMeta.push({ name: 'robots', content: 'noindex, nofollow' });
  }

  meta.meta = [...(meta.meta || []), ...socialMeta];

  return meta;
};

export const injectMetaTags = (document: Document, meta: PageMeta) => {
  // Update title
  document.title = meta.title;

  // Remove existing meta tags
  const existingMeta = document.getElementsByTagName('meta');
  Array.from(existingMeta).forEach(tag => {
    if (tag.parentNode) {
      tag.parentNode.removeChild(tag);
    }
  });

  // Add new meta tags
  meta.meta?.forEach(tag => {
    const metaTag = document.createElement('meta');
    if (tag.name) metaTag.setAttribute('name', tag.name);
    if (tag.property) metaTag.setAttribute('property', tag.property);
    metaTag.setAttribute('content', tag.content);
    document.head.appendChild(metaTag);
  });

  // Add favicon links
  const favicons = [
    { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
    { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
    { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
    { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
    { rel: 'manifest', href: '/site.webmanifest' }
  ];

  favicons.forEach(favicon => {
    const link = document.createElement('link');
    Object.entries(favicon).forEach(([attr, value]) => {
      link.setAttribute(attr, value);
    });
    document.head.appendChild(link);
  });
}; 