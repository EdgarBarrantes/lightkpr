/// <reference types="vite/client" />

interface MetaTag {
  name?: string;
  property?: string;
  content: string;
}

interface PageMeta {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  type?: string;
  noindex?: boolean;
  meta?: MetaTag[];
}

declare module '*.svg' {
  const content: string;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.ico' {
  const content: string;
  export default content;
}
