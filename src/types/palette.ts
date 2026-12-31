export interface RosePineColor {
  hex: string;
  rgb: string;
  hsl: string;
}

export interface RosePineHighlightColor extends RosePineColor {
  alpha: {
    hex: string;
    rgb: string;
    hsl: string;
  };
}

export interface RosePinePalette {
  base: RosePineColor;
  surface: RosePineColor;
  overlay: RosePineColor;
  muted: RosePineColor;
  subtle: RosePineColor;
  text: RosePineColor;
  love: RosePineColor;
  gold: RosePineColor;
  rose: RosePineColor;
  pine: RosePineColor;
  foam: RosePineColor;
  iris: RosePineColor;
  highlightLow: RosePineHighlightColor;
  highlightMed: RosePineHighlightColor;
  highlightHigh: RosePineHighlightColor;
}
