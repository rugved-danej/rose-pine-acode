import type { RosePinePalette } from "../types/palette";

const themes = window.acode.require("themes");
const ThemeBuilder = window.acode.require("themebuilder");

const registeredAppThemeIds: string[] = [];

export function registerAppTheme(
  name: string,
  type: "dark" | "light",
  themeId: string,
  p: RosePinePalette,
) {
  const appTheme = new ThemeBuilder(name, type, "free");

  appTheme.primaryColor = p.base.hex;
  appTheme.primaryTextColor = p.text.hex;
  appTheme.secondaryColor = p.surface.hex;
  appTheme.secondaryTextColor = p.subtle.hex;
  appTheme.activeColor = p.rose.hex;
  appTheme.activeIconColor = p.rose.hex;
  appTheme.linkTextColor = p.iris.hex;
  appTheme.borderColor = p.highlightLow.hex;

  appTheme.popupIconColor = p.text.hex;
  appTheme.popupBackgroundColor = p.surface.hex;
  appTheme.popupTextColor = p.text.hex;
  appTheme.popupActiveColor = p.rose.hex;
  appTheme.popupBorderColor = p.highlightMed.hex;

  appTheme.boxShadowColor = p.overlay.hex;
  appTheme.buttonBackgroundColor = p.rose.hex;
  appTheme.buttonTextColor = p.base.hex;
  appTheme.buttonActiveColor = p.love.hex;
  appTheme.activeTextColor = p.base.hex;
  appTheme.errorTextColor = p.love.hex;
  appTheme.successTextColor = p.foam.hex;
  appTheme.dangerColor = p.love.hex;
  appTheme.dangerTextColor = p.base.hex;
  appTheme.scrollbarColor = p.highlightMed.hex;

  appTheme.preferredEditorTheme = themeId;
  appTheme.preferredTerminalTheme = themeId;

  themes.add(appTheme);
  if (!registeredAppThemeIds.includes(appTheme.id)) {
    registeredAppThemeIds.push(appTheme.id);
  }
}

export function unregisterAppThemes() {
  for (const id of registeredAppThemeIds.splice(0)) {
    if (typeof themes.remove === "function") {
      themes.remove(id);
    } else if (typeof themes.unregister === "function") {
      themes.unregister(id);
    }
  }
}
