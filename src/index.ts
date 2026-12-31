import plugin from "../plugin.json";
import { variants } from "@rose-pine/palette";
import styles from "./styles/main.scss";

import { registerAppTheme, unregisterAppThemes } from "./theme/app";
import { registerTerminalTheme, unregisterTerminalTheme } from "./theme/terminal";
import { registerEditorTheme, unregisterEditorTheme } from "./theme/editor";
import { revertToDefaults } from "./utils/cleanup";

const STYLE_ID = "rose-pine-plugin-css";
const ACTIVE_CLASS = "rose-pine-active";
const settings = window.acode?.require("settings");

function syncToastScope(appTheme?: string) {
  const isRosePine = Boolean(
    appTheme && appTheme.toLowerCase().startsWith("rosé pine"),
  );
  document.documentElement.classList.toggle(ACTIVE_CLASS, isRosePine);
}

class RosePineTheme {
  baseUrl = "";
  $style: HTMLStyleElement | null = null;
  private onAppThemeChange = (appTheme: string) => {
    syncToastScope(appTheme);
  };

  async init() {
    document.getElementById(STYLE_ID)?.remove();
    this.$style = document.createElement("style");
    this.$style.id = STYLE_ID;
    this.$style.textContent = styles;
    document.head.append(this.$style);

    syncToastScope(settings?.value?.appTheme);
    settings?.on?.("update:appTheme", this.onAppThemeChange);

    for (const [flavorName, flavorData] of Object.entries(variants)) {
      const themeId = `rosePine${flavorName.charAt(0).toUpperCase() + flavorName.slice(1)}`;
      const isDawn = flavorName === "dawn";
      const name = isDawn
        ? "Rosé Pine Dawn"
        : flavorName === "moon"
          ? "Rosé Pine Moon"
          : "Rosé Pine";

      registerAppTheme(name, isDawn ? "light" : "dark", themeId, flavorData);
      registerTerminalTheme(themeId, flavorData, plugin.id);
      registerEditorTheme(themeId, name, isDawn, flavorData);
    }
  }

  async destroy() {
    settings?.off?.("update:appTheme", this.onAppThemeChange);
    document.documentElement.classList.remove(ACTIVE_CLASS);

    this.$style?.remove();
    this.$style = null;
    document.getElementById(STYLE_ID)?.remove();

    for (const flavorName of Object.keys(variants)) {
      const themeId = `rosePine${flavorName.charAt(0).toUpperCase() + flavorName.slice(1)}`;
      unregisterTerminalTheme(themeId, plugin.id);
      unregisterEditorTheme(themeId);
    }

    unregisterAppThemes();
    revertToDefaults();
  }
}

if (window.acode) {
  const acodePlugin = new RosePineTheme();
  window.acode.setPluginInit(plugin.id, async (baseUrl: string) => {
    if (!baseUrl.endsWith("/")) {
      baseUrl += "/";
    }
    acodePlugin.baseUrl = baseUrl;
    await acodePlugin.init();
  });
  window.acode.setPluginUnmount(plugin.id, () => {
    acodePlugin.destroy();
  });
}
