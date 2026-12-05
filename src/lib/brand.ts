/** True on breakglass.lightkpr.com (and breakglass.localhost in tests): same pages, Break Glass wording. */
export const BREAKGLASS = typeof location !== 'undefined' && ['breakglass.lightkpr.com', 'breakglass.localhost'].includes(location.hostname.replace(/\.$/, ''));
