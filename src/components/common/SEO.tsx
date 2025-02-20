import React from 'react';
import { Helmet } from 'react-helmet-async';
import { defaultSEOConfig } from '../../config/seo';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: string;
  noindex?: boolean;
  additionalMetaTags?: Array<{ name: string; content: string }>;
}

export function SEO({
  title = defaultSEOConfig.title,
  description = defaultSEOConfig.description,
  keywords = [],
  image = defaultSEOConfig.image,
  url = typeof window !== 'undefined' ? window.location.href : '',
  type = defaultSEOConfig.type,
  noindex = false,
  additionalMetaTags = [],
}: SEOProps) {
  // Combine base keywords with custom keywords, removing duplicates
  const allKeywords = Array.from(new Set([...defaultSEOConfig.baseKeywords, ...keywords]));
  
  // Get site URL from environment variable
  const siteUrl = import.meta.env.VITE_SITE_URL;
  if (!siteUrl) {
    console.warn('VITE_SITE_URL is not defined in environment variables');
  }

  // Construct full URLs
  const fullUrl = url.startsWith('http') ? url : `${siteUrl}${url}`;
  const fullImage = image.startsWith('http') ? image : `${siteUrl}${image}`;

  // Construct full title with brand name if not already included
  const fullTitle = title.includes('Lightkpr') ? title : `${title} | Lightkpr`;

  return (
    <Helmet>
      {/* Basic meta tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={allKeywords.join(', ')} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}

      {/* OpenGraph meta tags */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:image" content={fullImage} />
      <meta property="og:site_name" content="Lightkpr" />

      {/* Twitter meta tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullImage} />

      {/* Additional meta tags */}
      {additionalMetaTags.map((tag, index) => (
        <meta key={index} name={tag.name} content={tag.content} />
      ))}

      {/* Canonical URL */}
      <link rel="canonical" href={fullUrl} />
    </Helmet>
  );
} 