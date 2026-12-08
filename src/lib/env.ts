/** True in the downloadable single-file copy (built with `--mode standalone`). */
export const STANDALONE = import.meta.env.MODE === 'standalone';
export const SITE = 'https://lightkpr.com';
export const REPO = 'https://github.com/EdgarBarrantes/lightkpr';
/** A plain link only: no Ko-fi script or widget ever loads on these pages. */
export const KOFI = 'https://ko-fi.com/edgarbarrantesb';
/** The commit this copy was built from (set by the Docker build), or "dev". */
export const COMMIT: string = import.meta.env.VITE_COMMIT || 'dev';
/** SHA-256 of the downloadable copy built alongside this site (empty in dev and in the copy itself). */
export const OFFLINE_SHA256: string = typeof __OFFLINE_SHA256__ === 'string' ? __OFFLINE_SHA256__ : '';
export const OFFLINE_BYTES: number = typeof __OFFLINE_BYTES__ === 'number' ? __OFFLINE_BYTES__ : 0;
/** The downloadable single-file copy, served from both hosts. */
export const OFFLINE_URL = '/lightkpr-offline.html';
/** Links to the site itself: relative on the site, absolute in the downloaded copy. */
export const siteUrl = (path: string) => (STANDALONE ? SITE + path : path);
