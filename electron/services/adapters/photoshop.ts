import fs from 'node:fs';
import { hexToRgb } from '../../../shared/colors';
import type { NativeThemeMode, ThemeDefinition, ThemePalette } from '../../../shared/types';

/**
 * Verified mapping from Adobe Theme Studio semantic palette tokens
 * to real Photoshop UIColors.txt (Version 13.0 / Photoshop 2026) keys.
 * Only keys that actually exist in the target UIColors.txt are modified.
 */
export const PHOTOSHOP_UICOLOR_MAP: Array<{
  keyName: string;
  paletteKey: keyof ThemePalette;
}> = [
  // Core Canvas & Panel Surfaces
  { keyName: 'CanvasColor', paletteKey: 'mainBackground' },
  { keyName: 'PaletteFill', paletteKey: 'panelBackground' },
  { keyName: 'OWLPaletteFill', paletteKey: 'panelBackground' },
  { keyName: 'PanelMain', paletteKey: 'panelBackground' },
  { keyName: 'MondoBackgroundColor', paletteKey: 'mainBackground' },
  { keyName: 'DialogOptionsPane', paletteKey: 'secondaryBackground' },
  { keyName: 'UnselectedTab', paletteKey: 'secondaryBackground' },
  { keyName: 'TabSlot', paletteKey: 'toolbarBackground' },
  { keyName: 'PaletteFrame', paletteKey: 'borderColor' },
  { keyName: 'PaletteTitleInActive', paletteKey: 'secondaryTextColor' },
  { keyName: 'ToolTipDefaultBackground', paletteKey: 'secondaryBackground' },
  { keyName: 'ToolTipDefaultText', paletteKey: 'textColor' },
  { keyName: 'RulerBackground', paletteKey: 'sidebarBackground' },
  { keyName: 'RulerMarkers', paletteKey: 'accentColor' },
  { keyName: 'RulerText', paletteKey: 'textColor' },

  // Typography
  { keyName: 'DefaultText', paletteKey: 'textColor' },
  { keyName: 'WidgetText', paletteKey: 'textColor' },
  { keyName: 'WidgetLabelText', paletteKey: 'textColor' },
  { keyName: 'WidgetTextDisabled', paletteKey: 'secondaryTextColor' },
  { keyName: 'WidgetLabelTextDisabled', paletteKey: 'secondaryTextColor' },
  { keyName: 'StaticHeadingDescText', paletteKey: 'secondaryTextColor' },
  { keyName: 'HUDText', paletteKey: 'textColor' },
  { keyName: 'HUDBackground', paletteKey: 'panelBackground' },
  { keyName: 'HyperLink', paletteKey: 'highlightColor' },

  // Borders, Dividers & Frames (kept subtle & neutral — never loud accent lines between layers!)
  { keyName: 'BevelHighlight', paletteKey: 'borderColor' },
  { keyName: 'BevelShadow', paletteKey: 'borderColor' },
  { keyName: 'WidgetDivider', paletteKey: 'borderColor' },
  { keyName: 'WidgetGeneralFrame', paletteKey: 'borderColor' },
  { keyName: 'GroupFrame', paletteKey: 'borderColor' },
  { keyName: 'GripperStroke', paletteKey: 'borderColor' },
  { keyName: 'WidgetEditLowerFrame', paletteKey: 'accentColor' },
  { keyName: 'ScrollingListSeparator', paletteKey: 'borderColor' },

  // Lists, Selected Layers & Highlights
  { keyName: 'ScrollingListFill', paletteKey: 'panelBackground' },
  { keyName: 'ScrollingListAlternate', paletteKey: 'secondaryBackground' },
  { keyName: 'ScrollingListDarkBackground', paletteKey: 'mainBackground' },
  { keyName: 'ScrollingListSelected', paletteKey: 'selectionColor' },
  { keyName: 'ScrollingListSelectedDefault', paletteKey: 'selectionColor' },
  { keyName: 'ScrollingListSelectedOne', paletteKey: 'selectionColor' },
  { keyName: 'ScrollingListSelectedFrame', paletteKey: 'borderColor' },
  { keyName: 'ScrollingListSelectedFrameDefault', paletteKey: 'borderColor' },
  { keyName: 'ScrollingListSelectedFrameOne', paletteKey: 'borderColor' },
  { keyName: 'ScrollingListSubSelected', paletteKey: 'hoverColor' },
  { keyName: 'ScrollingListNeutralSelected', paletteKey: 'selectionColor' },
  { keyName: 'EditHighlight', paletteKey: 'accentColor' },
  { keyName: 'EditHighlightDefault', paletteKey: 'accentColor' },
  { keyName: 'TargetFocused', paletteKey: 'accentColor' },
  { keyName: 'TargetFocusedDefault', paletteKey: 'accentColor' },

  // Icons & Active Controls
  { keyName: 'IconFill', paletteKey: 'textColor' },
  { keyName: 'IconFillPale', paletteKey: 'secondaryTextColor' },
  { keyName: 'IconFillActive', paletteKey: 'accentColor' },
  { keyName: 'IconFrameActive', paletteKey: 'accentColor' },
  { keyName: 'WidgetIconButtonRolloverFill', paletteKey: 'hoverColor' },
  { keyName: 'WidgetIconButtonRolloverStroke', paletteKey: 'accentColor' },

  // Buttons, Inputs, Checkmarks & CTA
  { keyName: 'ButtonUpFill', paletteKey: 'buttonBackground' },
  { keyName: 'ButtonDownFill', paletteKey: 'activeColor' },
  { keyName: 'ButtonHoverRing', paletteKey: 'accentColor' },
  { keyName: 'ChooseButton', paletteKey: 'buttonBackground' },
  { keyName: 'ChooseButtonRollOver', paletteKey: 'hoverColor' },
  { keyName: 'WidgetButtonFill', paletteKey: 'buttonBackground' },
  { keyName: 'WidgetButtonFillPressed', paletteKey: 'activeColor' },
  { keyName: 'WidgetButtonStroke', paletteKey: 'borderColor' },
  { keyName: 'WidgetButtonStrokePressed', paletteKey: 'accentColor' },
  { keyName: 'WidgetPillStrokeCTA', paletteKey: 'accentColor' },
  { keyName: 'WidgetPillFillPressedCTA', paletteKey: 'activeColor' },
  { keyName: 'WidgetPillStrokeFocused', paletteKey: 'accentColor' },
  { keyName: 'WidgetFill', paletteKey: 'inputBackground' },
  { keyName: 'WidgetFillOn', paletteKey: 'accentColor' },
  { keyName: 'WidgetFillOnPressed', paletteKey: 'activeColor' },
  { keyName: 'WidgetStrokeOn', paletteKey: 'accentColor' },
  { keyName: 'WidgetStrokePressed', paletteKey: 'accentColor' },
  { keyName: 'WidgetStroke', paletteKey: 'borderColor' },
  { keyName: 'WidgetStrokeOnPressed', paletteKey: 'highlightColor' },
  { keyName: 'WidgetLightButtonStroke', paletteKey: 'accentColor' },
  { keyName: 'WidgetLightButtonFill', paletteKey: 'buttonBackground' },
  { keyName: 'WidgetPillStroke', paletteKey: 'accentColor' },
  { keyName: 'WidgetPrimaryFill', paletteKey: 'accentColor' },
  { keyName: 'TargetDefault', paletteKey: 'accentColor' },
  { keyName: 'WindowsMicroFrame', paletteKey: 'accentColor' },
  { keyName: 'SlotlistNoSlotArea', paletteKey: 'mainBackground' },
  { keyName: 'ScrollingListSelectedOverlay', paletteKey: 'selectionColor' },
  { keyName: 'WidgetCheck', paletteKey: 'accentColor' },
  { keyName: 'WinWidgetMark', paletteKey: 'highlightColor' },
  { keyName: 'WidgetFlyoutFill', paletteKey: 'inputBackground' },
  { keyName: 'WidgetFlyoutStroke', paletteKey: 'borderColor' },
  { keyName: 'WidgetFlyoutStrokeFocused', paletteKey: 'accentColor' },
  { keyName: 'ShareButton', paletteKey: 'accentColor' },
  { keyName: 'ShareButtonRollOver', paletteKey: 'hoverColor' },

  // Scrollbars & Sliders
  { keyName: 'WidgetScrollbarFill', paletteKey: 'mainBackground' },
  { keyName: 'WidgetScrollbarElevatorFill', paletteKey: 'accentColor' },
  { keyName: 'WidgetScrollbarFillPressed', paletteKey: 'highlightColor' },
  { keyName: 'WidgetScrollbarArrows', paletteKey: 'accentColor' },
  { keyName: 'WidgetSliderThumbStdFill', paletteKey: 'accentColor' },
  { keyName: 'WidgetSliderThumbGreyFill', paletteKey: 'accentColor' },
  { keyName: 'ColorSliderFrame', paletteKey: 'accentColor' },
  { keyName: 'Insertion', paletteKey: 'accentColor' },
  { keyName: 'ButtonFill', paletteKey: 'buttonBackground' },
  { keyName: 'Highlight', paletteKey: 'accentColor' },
  { keyName: 'Selection', paletteKey: 'selectionColor' }
];

const MODE_INDEX: Record<NativeThemeMode, number> = {
  lightest: 0,
  light: 1,
  dark: 2,
  darkest: 3
};

export interface PatchUIColorsResult {
  patchedContent: string;
  modifiedKeys: string[];
  skippedKeys: string[];
  modeIndex: number;
}

/**
 * Pure, testable patcher for Photoshop UIColors.txt.
 * Preserves unknown keys, formatting, and alpha values.
 */
export function patchPhotoshopUIColors(
  originalContent: string,
  theme: ThemeDefinition
): PatchUIColorsResult {
  const modeIndex = MODE_INDEX[theme.nativeBaseMode] ?? 3;
  let content = originalContent;
  const modifiedKeys: string[] = [];
  const skippedKeys: string[] = [];

  for (const mapping of PHOTOSHOP_UICOLOR_MAP) {
    const rgb = hexToRgb(theme.palette[mapping.paletteKey]);
    const blockRegex = new RegExp(
      `((?:^|\\n)\\s*${mapping.keyName}\\s*:[\\s\\S]*?\\[)([\\s\\S]*?)(\\n\\s*\\])`,
      'm'
    );

    const match = content.match(blockRegex);
    if (!match) {
      skippedKeys.push(mapping.keyName);
      continue;
    }

    const rowRegex = /\[\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\]/g;
    const rows = match[2].match(rowRegex);
    if (!rows || rows.length < 4) {
      skippedKeys.push(mapping.keyName);
      continue;
    }

    let rowIdx = 0;
    const updatedBody = match[2].replace(rowRegex, (rowText) => {
      const currentIdx = rowIdx++;
      if (currentIdx !== modeIndex) return rowText;
      const alphaMatch = rowText.match(/,\s*([\d.]+)\s*\]/);
      const alpha = alphaMatch ? alphaMatch[1] : '1.0';
      return `[ ${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha} ]`;
    });

    content = content.replace(match[0], `${match[1]}${updatedBody}${match[3]}`);
    modifiedKeys.push(mapping.keyName);
  }

  return {
    patchedContent: content,
    modifiedKeys,
    skippedKeys,
    modeIndex
  };
}

export function validateUIColorsStructure(content: string): { valid: boolean; reason?: string } {
  if (!content.includes('Colors:')) {
    return { valid: false, reason: 'Missing "Colors:" block — file does not appear to be a valid Photoshop UIColors.txt.' };
  }
  const openBraces = (content.match(/\{/g) || []).length;
  const closeBraces = (content.match(/\}/g) || []).length;
  if (openBraces !== closeBraces || openBraces === 0) {
    return { valid: false, reason: `Unbalanced braces detected (${openBraces} open, ${closeBraces} close).` };
  }
  return { valid: true };
}

export function getPhotoshopExtendScriptForNativeTheme(mode: NativeThemeMode): string {
  const constantMap: Record<NativeThemeMode, string> = {
    lightest: 'kPanelBrightnessOriginal',
    light: 'kPanelBrightnessLightGray',
    dark: 'kPanelBrightnessMediumGray',
    darkest: 'kPanelBrightnessDarkGray'
  };
  return `// Adobe Theme Studio - Official Photoshop Action Manager Native Theme Script
// Mode: ${mode} (${constantMap[mode]})
var desc = new ActionDescriptor();
var ref = new ActionReference();
ref.putProperty(charIDToTypeID("Prpr"), stringIDToTypeID("interfacePrefs"));
ref.putEnumerated(charIDToTypeID("capp"), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
desc.putReference(charIDToTypeID("null"), ref);
var ifaceDesc = new ActionDescriptor();
ifaceDesc.putEnumerated(
  stringIDToTypeID("kuiBrightnessLevel"),
  stringIDToTypeID("kuiBrightnessLevel"),
  stringIDToTypeID("${constantMap[mode]}")
);
desc.putObject(charIDToTypeID("T   "), stringIDToTypeID("interfacePrefs"), ifaceDesc);
executeAction(charIDToTypeID("setd"), desc, DialogModes.NO);
`;
}

export function writeFileSafely(targetPath: string, content: string): void {
  fs.writeFileSync(targetPath, content, 'utf-8');
}
