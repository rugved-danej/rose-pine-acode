const themes = window.acode.require("themes");
const settings = window.acode.require("settings");
const toast = window.acode.require("toast");

export function revertToDefaults() {
  let reverted = false;

  if (
    settings?.value?.appTheme &&
    settings.value.appTheme.toLowerCase().startsWith("rosé pine")
  ) {
    settings.update({ appTheme: "dark" }, false, false);

    const darkTheme = themes.get("dark");
    if (darkTheme) {
      document.body.setAttribute("theme-type", darkTheme.type);
      document.documentElement.style.backgroundColor = darkTheme.primaryColor;
      localStorage.__primary_color = darkTheme.primaryColor;

      const $style = document.head.querySelector("style#app-theme");
      if ($style) {
        $style.textContent = darkTheme.css;
      }

      if (window.system && window.system.setUiTheme) {
        const hexTheme = darkTheme.toJSON("hex");
        const primaryHex = hexTheme.primaryColor || darkTheme.primaryColor;
        window.system.setUiTheme(
          primaryHex,
          hexTheme,
          () => {},
          () => {},
        );
      }
    }
    reverted = true;
  }

  if (
    settings?.value?.editorTheme &&
    settings.value.editorTheme.toLowerCase().startsWith("rosepine")
  ) {
    settings.update({ editorTheme: "one_dark" }, false, false);
    if (window.editorManager && window.editorManager.editor) {
      window.editorManager.editor.setTheme("one_dark");
    }
    reverted = true;
  }

  const termTheme = settings?.value?.terminalSettings?.theme;
  if (termTheme && termTheme.toLowerCase().startsWith("rosepine")) {
    const termSettings = settings.value.terminalSettings;
    settings.update(
      { terminalSettings: { ...termSettings, theme: "dark" } },
      false,
      false,
    );
    reverted = true;
  }

  if (reverted && toast) {
    toast("Rosé Pine uninstalled. Switched back to defaults.", 3000);
  }
}
