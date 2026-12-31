import type { RosePinePalette } from "../types/palette";

const editorThemes = window.acode.require("editorthemes");

export function registerEditorTheme(
  themeId: string,
  name: string,
  isDawn: boolean,
  p: RosePinePalette,
) {
  if (
    !editorThemes ||
    !editorThemes.cm ||
    !editorThemes.cm.tags ||
    !editorThemes.cm.HighlightStyle ||
    !editorThemes.cm.syntaxHighlighting
  ) {
    return;
  }

  const { HighlightStyle, syntaxHighlighting, tags: t } = editorThemes.cm;
  const bracketBg = `${p.love.hex}33`;

  const config = {
    name: themeId,
    caption: name,
    dark: !isDawn,
    background: p.base.hex,
    foreground: p.text.hex,
    selection: p.highlightMed.alpha.rgb,
    selectionMatch: p.highlightLow.alpha.rgb,
    cursor: p.text.hex,
    dropdownBackground: p.surface.hex,
    dropdownBorder: p.highlightMed.hex,
    activeLine: p.highlightLow.alpha.rgb,
    lineNumber: p.muted.hex,
    lineNumberActive: p.text.hex,
    matchingBracket: bracketBg,
    keyword: p.pine.hex,
    string: p.gold.hex,
    number: p.rose.hex,
    comment: p.muted.hex,
    function: p.rose.hex,
    variable: p.text.hex,
    type: p.foam.hex,
    class: p.foam.hex,
    constant: p.pine.hex,
    operator: p.subtle.hex,
    invalid: p.love.hex,
    heading: p.text.hex,
    regexp: p.pine.hex,
    tag: p.foam.hex,
  };

  const highlightStyle = HighlightStyle.define([
    { tag: t.keyword, color: p.pine.hex },
    { tag: [t.name, t.deleted, t.character, t.macroName], color: p.text.hex },
    { tag: [t.propertyName, t.labelName], color: p.text.hex },
    { tag: [t.variableName], color: p.text.hex, fontStyle: "italic" },
    {
      tag: [t.function(t.variableName), t.function(t.propertyName)],
      color: p.rose.hex,
    },
    {
      tag: [t.color, t.constant(t.name), t.standard(t.name)],
      color: p.pine.hex,
    },
    { tag: [t.definition(t.name)], color: p.rose.hex },
    { tag: [t.typeName, t.className, t.namespace], color: p.foam.hex },
    { tag: t.operator, color: p.subtle.hex },
    { tag: t.url, color: p.iris.hex },
    { tag: [t.escape, t.regexp], color: p.pine.hex },
    { tag: [t.meta, t.punctuation, t.separator], color: p.subtle.hex },
    { tag: t.comment, color: p.muted.hex, fontStyle: "italic" },
    { tag: t.strong, fontWeight: "bold" },
    { tag: t.emphasis, fontStyle: "italic" },
    { tag: t.strikethrough, textDecoration: "line-through" },
    { tag: t.link, color: p.iris.hex, textDecoration: "underline" },
    { tag: t.heading, fontWeight: "bold", color: p.text.hex },
    { tag: [t.bool, t.number], color: p.rose.hex },
    { tag: [t.processingInstruction, t.string, t.inserted], color: p.gold.hex },
    { tag: t.invalid, color: p.love.hex },
  ]);

  editorThemes.register({
    id: themeId,
    caption: name,
    dark: !isDawn,
    config,
    extensions: [
      editorThemes.createTheme({
        dark: !isDawn,
        styles: {
          "&": {
            color: p.text.hex,
            backgroundColor: p.base.hex,
          },
          ".cm-content": {
            caretColor: p.text.hex,
          },
          "&.cm-focused .cm-cursor, .cm-cursor, .cm-dropCursor": {
            borderLeftColor: p.text.hex,
          },
          "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, &.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
            {
              backgroundColor: p.highlightMed.alpha.rgb,
            },
          ".cm-panels": {
            backgroundColor: p.surface.hex,
            color: p.text.hex,
          },
          ".cm-panels.cm-panels-top": {
            borderBottom: `1px solid ${p.highlightMed.hex}`,
          },
          ".cm-panels.cm-panels-bottom": {
            borderTop: `1px solid ${p.highlightMed.hex}`,
          },
          ".cm-activeLine": {
            backgroundColor: p.highlightLow.alpha.rgb,
          },
          ".cm-gutters": {
            backgroundColor: p.base.hex,
            color: p.muted.hex,
            border: "none",
          },
          ".cm-activeLineGutter": {
            backgroundColor: p.highlightLow.alpha.rgb,
            color: p.text.hex,
          },
          ".cm-foldPlaceholder": {
            backgroundColor: "transparent",
            border: "none",
            color: p.muted.hex,
          },
          ".cm-placeholder": {
            color: p.muted.hex,
          },
          ".cm-selectionMatch": {
            backgroundColor: p.highlightLow.alpha.rgb,
          },
          ".cm-searchMatch": {
            backgroundColor: p.highlightLow.alpha.rgb,
            outline: `1px solid ${p.highlightMed.hex}`,
          },
          ".cm-searchMatch.cm-searchMatch-selected": {
            backgroundColor: p.highlightMed.alpha.rgb,
            outline: `1px solid ${p.highlightHigh.hex}`,
          },
          "&.cm-focused .cm-matchingBracket, .cm-matchingBracket": {
            backgroundColor: bracketBg,
            color: p.gold.hex,
            fontWeight: "bold",
          },
          "&.cm-focused .cm-nonmatchingBracket, .cm-nonmatchingBracket": {
            backgroundColor: bracketBg,
            color: p.love.hex,
          },
          ".cm-tooltip": {
            border: `1px solid ${p.highlightMed.hex}`,
            backgroundColor: p.surface.hex,
            color: p.text.hex,
          },
          ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
            backgroundColor: p.highlightLow.alpha.rgb,
            color: p.rose.hex,
          },
        },
      }),
      syntaxHighlighting(highlightStyle),
    ],
  });
}

export function unregisterEditorTheme(themeId: string) {
  if (editorThemes && typeof editorThemes.unregister === "function") {
    editorThemes.unregister(themeId);
  }
}
