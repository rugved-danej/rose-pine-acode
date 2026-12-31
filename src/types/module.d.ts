declare module "*.css" {
  const content: string;
  export default content;
}

declare module "*.scss" {
  const content: string;
  export default content;
}

declare namespace Acode {
  interface ThemeBuilder {
    preferredTerminalTheme?: string | null;
    successTextColor: string;
    dangerTextColor: string;
  }

  interface Themes {
    remove?(id: string): void;
    unregister?(id: string): void;
  }

  interface ISettings {
    terminalSettings?: {
      theme?: string;
      [key: string]: unknown;
    };
  }
}

interface System {
  setUiTheme(
    systemBarColor: string,
    theme: Record<string, string> | "dark" | "light",
    success?: SystemSuccessCallback,
    error?: SystemErrorCallback,
  ): void;
}

interface Window {
  system?: System;
}
