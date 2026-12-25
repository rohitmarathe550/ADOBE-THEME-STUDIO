import type { AdobeThemeStudioAPI } from '../../electron/preload';

declare global {
  interface Window {
    adobeThemeStudio: AdobeThemeStudioAPI;
  }
}

export {};
