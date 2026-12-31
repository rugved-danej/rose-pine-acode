import test from "node:test";
import assert from "node:assert/strict";
import plugin from "../plugin.json";

type Listener = (value: string) => void;

interface MockElement {
  id: string;
  tagName: string;
  textContent: string;
  attributes: Record<string, string>;
  style: Record<string, string>;
  classList: {
    toggle: (cls: string, force?: boolean) => boolean;
    remove: (...classes: string[]) => void;
    contains: (cls: string) => boolean;
  };
  setAttribute: (name: string, value: string) => void;
  getAttribute: (name: string) => string | undefined;
  remove: () => void;
}

interface MockEnv {
  settings: Record<string, any> | undefined;
  themes: Record<string, any>;
  ThemeBuilder: new (name: string, type: string, version: string) => Record<string, any>;
  editorThemes: Record<string, any> | undefined;
  terminal: Record<string, any> | undefined;
  toastCalls: Array<{ message: string; duration?: number }>;
  system: { setUiTheme?: (...args: any[]) => void } | undefined;
  editorManager: { editor?: { setTheme: (theme: string) => void } } | undefined;
  headElements: MockElement[];
  documentElement: MockElement;
  body: MockElement;
  localStorage: Record<string, string>;
  registeredAppThemes: Array<Record<string, any>>;
  removedAppThemeIds: string[];
  unregisteredAppThemeIds: string[];
  registeredEditorThemes: Array<Record<string, any>>;
  unregisteredEditorThemeIds: string[];
  registeredTerminalThemes: Array<{ id: string; theme: Record<string, string>; pluginId: string }>;
  unregisteredTerminalThemes: Array<{ id: string; pluginId: string }>;
  settingsUpdates: Array<{ patch: Record<string, any>; showToast?: boolean; save?: boolean }>;
  uiThemeCalls: Array<{ primaryHex: string; hexTheme: Record<string, string> }>;
  editorSetThemeCalls: string[];
  emitSetting: (event: string, value: string) => void;
}

function createElement(tagName: string, onRemove?: (el: MockElement) => void): MockElement {
  const classes = new Set<string>();
  const el: MockElement = {
    id: "",
    tagName: tagName.toUpperCase(),
    textContent: "",
    attributes: {},
    style: {},
    classList: {
      toggle(cls: string, force?: boolean) {
        if (force === undefined) {
          if (classes.has(cls)) {
            classes.delete(cls);
            return false;
          }
          classes.add(cls);
          return true;
        }
        if (force) {
          classes.add(cls);
          return true;
        }
        classes.delete(cls);
        return false;
      },
      remove(...clsList: string[]) {
        for (const c of clsList) classes.delete(c);
      },
      contains(cls: string) {
        return classes.has(cls);
      },
    },
    setAttribute(name: string, value: string) {
      el.attributes[name] = value;
    },
    getAttribute(name: string) {
      return el.attributes[name];
    },
    remove() {
      onRemove?.(el);
    },
  };
  return el;
}

function createMockEnv(options: {
  version: "1.11.8" | "1.12.x" | "1.13.12" | "1.13.22-nightly" | "degraded";
  initialAppTheme?: string;
  initialEditorTheme?: string;
  initialTerminalTheme?: string;
} ): MockEnv {
  const listeners = new Map<string, Set<Listener>>();
  const headElements: MockElement[] = [];
  const registeredAppThemes: Array<Record<string, any>> = [];
  const removedAppThemeIds: string[] = [];
  const unregisteredAppThemeIds: string[] = [];
  const registeredEditorThemes: Array<Record<string, any>> = [];
  const unregisteredEditorThemeIds: string[] = [];
  const registeredTerminalThemes: Array<{ id: string; theme: Record<string, string>; pluginId: string }> = [];
  const unregisteredTerminalThemes: Array<{ id: string; pluginId: string }> = [];
  const settingsUpdates: Array<{ patch: Record<string, any>; showToast?: boolean; save?: boolean }> = [];
  const uiThemeCalls: Array<{ primaryHex: string; hexTheme: Record<string, string> }> = [];
  const editorSetThemeCalls: string[] = [];
  const toastCalls: Array<{ message: string; duration?: number }> = [];

  const appThemeStyle = createElement("style", (el) => {
    const idx = headElements.indexOf(el);
    if (idx !== -1) headElements.splice(idx, 1);
  });
  appThemeStyle.id = "app-theme";
  appThemeStyle.textContent = "/* initial */";
  headElements.push(appThemeStyle);

  const darkThemeObj = {
    id: "dark",
    type: "dark",
    primaryColor: "#1e1e1e",
    css: ":root { --primary: #1e1e1e; }",
    toJSON(format?: string) {
      if (format === "hex") {
        return {
          primaryColor: "#1e1e1e",
          secondaryColor: "#252526",
        };
      }
      return { primaryColor: "rgb(30, 30, 30)" };
    },
  };

  class MockThemeBuilder {
    id: string;
    name: string;
    type: string;
    version: string;
    darkenedPrimaryColor?: string;
    [key: string]: any;

    constructor(name: string, type: string, version: string) {
      this.name = name;
      this.type = type;
      this.version = version;
      this.id = name.toLowerCase().replace(/\s+/g, "-");
    }
  }

  const isDegraded = options.version === "degraded";
  const usesThemesUnregister = options.version === "1.11.8";

  const settingsValue: Record<string, any> = {
    appTheme: options.initialAppTheme ?? "dark",
    editorTheme: options.initialEditorTheme ?? "one_dark",
    terminalSettings: {
      theme: options.initialTerminalTheme ?? "dark",
      fontSize: 12,
    },
  };

  const settings: Record<string, any> = isDegraded
    ? {
        value: settingsValue,
        update(patch: Record<string, any>, showToast?: boolean, save?: boolean) {
          Object.assign(settingsValue, patch);
          settingsUpdates.push({ patch, showToast, save });
        },
      }
    : {
        value: settingsValue,
        on(event: string, cb: Listener) {
          if (!listeners.has(event)) listeners.set(event, new Set());
          listeners.get(event)!.add(cb);
        },
        off(event: string, cb: Listener) {
          listeners.get(event)?.delete(cb);
        },
        update(patch: Record<string, any>, showToast?: boolean, save?: boolean) {
          Object.assign(settingsValue, patch);
          settingsUpdates.push({ patch, showToast, save });
        },
      };

  const themes: Record<string, any> = {
    add(theme: Record<string, any>) {
      registeredAppThemes.push(theme);
    },
    get(id: string) {
      if (id === "dark") return darkThemeObj;
      return registeredAppThemes.find((t) => t.id === id);
    },
  };

  if (!isDegraded) {
    if (usesThemesUnregister) {
      themes.unregister = (id: string) => {
        unregisteredAppThemeIds.push(id);
      };
    } else {
      themes.remove = (id: string) => {
        removedAppThemeIds.push(id);
      };
    }
  }

  const editorThemes: Record<string, any> = isDegraded
    ? {
        register(spec: Record<string, any>) {
          registeredEditorThemes.push(spec);
        },
      }
    : {
        cm: {
          HighlightStyle: {
            define(specs: any[]) {
              return { specs };
            },
          },
          syntaxHighlighting(style: any) {
            return { syntaxHighlighting: style };
          },
          tags: new Proxy(
            {},
            {
              get(_t, prop) {
                if (prop === "function") {
                  return (inner: any) => ({ tag: "function", inner });
                }
                if (prop === "constant" || prop === "standard" || prop === "definition") {
                  return (inner: any) => ({ tag: String(prop), inner });
                }
                return { tag: String(prop) };
              },
            },
          ),
        },
        createTheme(opts: Record<string, any>) {
          return { cmTheme: opts };
        },
        register(spec: Record<string, any>) {
          registeredEditorThemes.push(spec);
        },
        unregister(id: string) {
          unregisteredEditorThemeIds.push(id);
        },
      };

  const terminal: Record<string, any> = isDegraded
    ? {}
    : {
        themes: {
          register(id: string, theme: Record<string, string>, pluginId: string) {
            registeredTerminalThemes.push({ id, theme, pluginId });
          },
          unregister(id: string, pluginId: string) {
            unregisteredTerminalThemes.push({ id, pluginId });
          },
        },
      };

  return {
    settings,
    themes,
    ThemeBuilder: MockThemeBuilder,
    editorThemes,
    terminal,
    toastCalls,
    system: {
      setUiTheme(primaryHex: string, hexTheme: Record<string, string>) {
        uiThemeCalls.push({ primaryHex, hexTheme });
      },
    },
    editorManager: {
      editor: {
        setTheme(theme: string) {
          editorSetThemeCalls.push(theme);
        },
      },
    },
    headElements,
    documentElement: createElement("html"),
    body: createElement("body"),
    localStorage: {},
    registeredAppThemes,
    removedAppThemeIds,
    unregisteredAppThemeIds,
    registeredEditorThemes,
    unregisteredEditorThemeIds,
    registeredTerminalThemes,
    unregisteredTerminalThemes,
    settingsUpdates,
    uiThemeCalls,
    editorSetThemeCalls,
    emitSetting(event: string, value: string) {
      for (const cb of listeners.get(event) ?? []) {
        cb(value);
      }
    },
  };
}

let activeEnv: MockEnv = createMockEnv({ version: "1.12.x" });
let initFn: ((baseUrl: string) => Promise<void>) | null = null;
let unmountFn: (() => Promise<void> | void) | null = null;

function proxyModule<T extends object>(getter: () => T | undefined): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      const obj = getter();
      if (!obj) return undefined;
      const val = Reflect.get(obj, prop);
      return typeof val === "function" ? val.bind(obj) : val;
    },
    set(_target, prop, value) {
      const obj = getter();
      if (!obj) return false;
      return Reflect.set(obj, prop, value);
    },
    has(_target, prop) {
      const obj = getter();
      return obj ? prop in obj : false;
    },
  });
}

function installGlobalShims() {
  const ThemeBuilderProxy = class {
    constructor(name: string, type: string, version: string) {
      return new activeEnv.ThemeBuilder(name, type, version);
    }
  };

  const modules: Record<string, any> = {
    settings: proxyModule(() => activeEnv.settings),
    themes: proxyModule(() => activeEnv.themes),
    themebuilder: ThemeBuilderProxy,
    editorthemes: proxyModule(() => activeEnv.editorThemes),
    terminal: proxyModule(() => activeEnv.terminal),
    toast: (message: string, duration?: number) => {
      activeEnv.toastCalls.push({ message, duration });
    },
  };

  (globalThis as any).localStorage = new Proxy(
    {},
    {
      get(_t, prop) {
        return Reflect.get(activeEnv.localStorage, prop);
      },
      set(_t, prop, value) {
        return Reflect.set(activeEnv.localStorage, prop, value);
      },
    },
  );

  (globalThis as any).document = {
    get documentElement() {
      return activeEnv.documentElement;
    },
    get body() {
      return activeEnv.body;
    },
    head: {
      append(...els: MockElement[]) {
        for (const el of els) activeEnv.headElements.push(el);
      },
      querySelector(selector: string) {
        if (selector === "style#app-theme") {
          return activeEnv.headElements.find(
            (el) => el.tagName === "STYLE" && el.id === "app-theme",
          ) ?? null;
        }
        return null;
      },
    },
    getElementById(id: string) {
      return activeEnv.headElements.find((el) => el.id === id) ?? null;
    },
    createElement(tag: string) {
      return createElement(tag, (el) => {
        const idx = activeEnv.headElements.indexOf(el);
        if (idx !== -1) activeEnv.headElements.splice(idx, 1);
      });
    },
  };

  (globalThis as any).window = {
    get system() {
      return activeEnv.system;
    },
    get editorManager() {
      return activeEnv.editorManager;
    },
    acode: {
      require(name: string) {
        return modules[name];
      },
      setPluginInit(id: string, fn: (baseUrl: string) => Promise<void>) {
        assert.equal(id, plugin.id);
        initFn = fn;
      },
      setPluginUnmount(id: string, fn: () => Promise<void> | void) {
        assert.equal(id, plugin.id);
        unmountFn = fn;
      },
    },
  };
}

installGlobalShims();
await import("../src/index.ts");

test("Acode v1.11.8 (967) & v1.12.x: registers all 3 app, editor, and terminal themes", async () => {
  for (const version of ["1.11.8", "1.12.x"] as const) {
    activeEnv = createMockEnv({ version });
    await initFn!("file:///plugins/rose-pine");

    // 3 App Themes
    assert.equal(activeEnv.registeredAppThemes.length, 3);
    const byName = new Map(activeEnv.registeredAppThemes.map((t) => [t.name, t]));
    const mainApp = byName.get("Rosé Pine")!;
    const moonApp = byName.get("Rosé Pine Moon")!;
    const dawnApp = byName.get("Rosé Pine Dawn")!;

    assert.ok(mainApp && moonApp && dawnApp);
    assert.equal(mainApp.type, "dark");
    assert.equal(moonApp.type, "dark");
    assert.equal(dawnApp.type, "light");
    assert.equal(mainApp.preferredEditorTheme, "rosePineMain");
    assert.equal(moonApp.preferredEditorTheme, "rosePineMoon");
    assert.equal(dawnApp.preferredEditorTheme, "rosePineDawn");
    assert.equal(mainApp.preferredTerminalTheme, "rosePineMain");
    assert.equal(moonApp.preferredTerminalTheme, "rosePineMoon");
    assert.equal(dawnApp.preferredTerminalTheme, "rosePineDawn");

    // Must not override darkenedPrimaryColor
    for (const appTheme of [mainApp, moonApp, dawnApp]) {
      assert.equal(appTheme.darkenedPrimaryColor, undefined);
      assert.ok(appTheme.successTextColor);
      assert.ok(appTheme.dangerTextColor);
    }

    // 3 Editor Themes
    assert.equal(activeEnv.registeredEditorThemes.length, 3);
    const editorById = new Map(activeEnv.registeredEditorThemes.map((e) => [e.id, e]));
    const mainEd = editorById.get("rosePineMain")!;
    const moonEd = editorById.get("rosePineMoon")!;
    const dawnEd = editorById.get("rosePineDawn")!;

    assert.equal(mainEd.dark, true);
    assert.equal(moonEd.dark, true);
    assert.equal(dawnEd.dark, false);
    assert.equal(dawnEd.config.dark, false);

    const requiredConfigKeys = [
      "name",
      "caption",
      "dark",
      "background",
      "foreground",
      "selection",
      "selectionMatch",
      "cursor",
      "dropdownBackground",
      "dropdownBorder",
      "activeLine",
      "lineNumber",
      "lineNumberActive",
      "matchingBracket",
      "keyword",
      "string",
      "number",
      "comment",
      "function",
      "variable",
      "type",
      "class",
      "constant",
      "operator",
      "invalid",
      "heading",
      "regexp",
      "tag",
    ];

    for (const ed of [mainEd, moonEd, dawnEd]) {
      for (const key of requiredConfigKeys) {
        assert.notEqual(ed.config[key], undefined, `missing config.${key} for ${ed.id}`);
      }
      assert.match(ed.config.activeLine, /^rgba\(/);
      assert.match(ed.config.selection, /^rgba\(/);
      assert.match(ed.config.selectionMatch, /^rgba\(/);
      const cmStyles = ed.extensions[0].cmTheme.styles;
      assert.match(cmStyles[".cm-activeLine"].backgroundColor, /^rgba\(/);
      assert.match(
        cmStyles[
          "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, &.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection"
        ].backgroundColor,
        /^rgba\(/,
      );
    }

    // 3 Terminal Themes
    assert.equal(activeEnv.registeredTerminalThemes.length, 3);
    for (const term of activeEnv.registeredTerminalThemes) {
      assert.equal(term.pluginId, plugin.id);
      assert.match(term.theme.selectionBackground, /^#[0-9a-f]{8}$/i);
    }

    await unmountFn!();
    if (version === "1.11.8") {
      assert.equal(activeEnv.unregisteredAppThemeIds.length, 3);
    } else {
      assert.equal(activeEnv.removedAppThemeIds.length, 3);
    }
  }
});

test("Acode v1.13.12 (1034) & v1.13.22+ Nightly: lowercase editorTheme & Rosé Pine cleanup revert", async () => {
  const cases = [
    { version: "1.13.12" as const, appTheme: "Rosé Pine", editorTheme: "rosepinemain", terminalTheme: "rosepinemain" },
    { version: "1.13.22-nightly" as const, appTheme: "Rosé Pine Moon", editorTheme: "rosepinemoon", terminalTheme: "rosepinemoon" },
    { version: "1.13.22-nightly" as const, appTheme: "Rosé Pine Dawn", editorTheme: "rosepinedawn", terminalTheme: "rosepinedawn" },
  ];

  for (const c of cases) {
    activeEnv = createMockEnv({
      version: c.version,
      initialAppTheme: c.appTheme,
      initialEditorTheme: c.editorTheme,
      initialTerminalTheme: c.terminalTheme,
    });

    await initFn!("file:///plugins/rose-pine/");
    assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), true);

    await unmountFn!();

    // Settings reverted
    assert.equal(activeEnv.settings!.value.appTheme, "dark");
    assert.equal(activeEnv.settings!.value.editorTheme, "one_dark");
    assert.equal(activeEnv.settings!.value.terminalSettings.theme, "dark");

    // DOM, localStorage, system UI, editor, toast reverted
    assert.equal(activeEnv.body.getAttribute("theme-type"), "dark");
    assert.equal(activeEnv.documentElement.style.backgroundColor, "#1e1e1e");
    assert.equal(activeEnv.localStorage.__primary_color, "#1e1e1e");
    assert.equal(
      activeEnv.headElements.find((el) => el.id === "app-theme")?.textContent,
      ":root { --primary: #1e1e1e; }",
    );
    assert.equal(activeEnv.uiThemeCalls.length, 1);
    assert.equal(activeEnv.uiThemeCalls[0].primaryHex, "#1e1e1e");
    assert.deepEqual(activeEnv.uiThemeCalls[0].hexTheme, {
      primaryColor: "#1e1e1e",
      secondaryColor: "#252526",
    });
    assert.deepEqual(activeEnv.editorSetThemeCalls, ["one_dark"]);
    assert.equal(activeEnv.toastCalls.length, 1);
    assert.match(activeEnv.toastCalls[0].message, /Rosé Pine uninstalled/);
  }
});

test("Degraded / missing API environment: zero uncaught throws on init() and destroy()", async () => {
  activeEnv = createMockEnv({ version: "degraded" });

  await assert.doesNotReject(async () => {
    await initFn!("file:///plugins/rose-pine/");
  });

  // App themes still registered; editor & terminal skipped safely
  assert.equal(activeEnv.registeredAppThemes.length, 3);
  assert.equal(activeEnv.registeredEditorThemes.length, 0);
  assert.equal(activeEnv.registeredTerminalThemes.length, 0);

  await assert.doesNotReject(async () => {
    await unmountFn!();
  });
});

test("Lifecycle & CSS scoping: style deduplication, html.rose-pine-active toggle, full destroy() cleanup", async () => {
  activeEnv = createMockEnv({
    version: "1.12.x",
    initialAppTheme: "dark",
  });

  await initFn!("file:///plugins/rose-pine/");
  assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), false);
  assert.equal(
    activeEnv.headElements.filter((el) => el.id === "rose-pine-plugin-css").length,
    1,
  );

  // Re-init deduplicates #rose-pine-plugin-css
  await initFn!("file:///plugins/rose-pine/");
  assert.equal(
    activeEnv.headElements.filter((el) => el.id === "rose-pine-plugin-css").length,
    1,
  );

  // Toggle html.rose-pine-active via update:appTheme
  activeEnv.emitSetting("update:appTheme", "Rosé Pine Moon");
  assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), true);

  activeEnv.emitSetting("update:appTheme", "One Dark");
  assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), false);

  activeEnv.emitSetting("update:appTheme", "Rosé Pine Dawn");
  assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), true);

  // Full cleanup on destroy()
  await unmountFn!();
  assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), false);
  assert.equal(
    activeEnv.headElements.filter((el) => el.id === "rose-pine-plugin-css").length,
    0,
  );
  assert.deepEqual(activeEnv.unregisteredEditorThemeIds, [
    "rosePineMain",
    "rosePineMoon",
    "rosePineDawn",
  ]);
  assert.deepEqual(
    activeEnv.unregisteredTerminalThemes.map((t) => t.id),
    ["rosePineMain", "rosePineMoon", "rosePineDawn"],
  );
  assert.equal(activeEnv.removedAppThemeIds.length, 3);

  // Listener was removed on destroy(), so subsequent setting events do not re-add class
  activeEnv.emitSetting("update:appTheme", "Rosé Pine");
  assert.equal(activeEnv.documentElement.classList.contains("rose-pine-active"), false);
});
