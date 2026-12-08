/// <reference types="vite/client" />

declare const __OFFLINE_SHA256__: string | undefined;
declare const __OFFLINE_BYTES__: number | undefined;
interface ImportMetaEnv {
  readonly VITE_COMMIT?: string;
}
