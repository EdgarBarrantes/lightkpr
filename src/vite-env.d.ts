/// <reference types="vite/client" />

declare const __OFFLINE_SHA256__: string | undefined;
interface ImportMetaEnv {
  readonly VITE_COMMIT?: string;
}
