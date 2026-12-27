import { THEME_SCHEMA_VERSION } from './schema';
import type { AdobeAppId, ThemeCompatibilityRule, ThemeDefinition } from './types';

const COMPATIBILITY_PS: ThemeCompatibilityRule[] = [
  {
    appId: 'photoshop',
    minVersion: '24.0',
    maxTestedVersion: '27.6',
    requiredUxpVersion: '7.0',
    status: 'compatible',
    supportedFeatures: [
      'UIColors.txt Full Accent + Background Engine (95+ keys)',
      'UXP Companion Panel Sync (Offline Local)',
      'Native Theme Switch (.jsx Script)'
    ],
    unsupportedFeatures: ['Live host UI recoloring without restart']
  }
];

const COMPATIBILITY_PR: ThemeCompatibilityRule[] = [
  {
    appId: 'premiere',
    minVersion: '25.0',
    maxTestedVersion: '26.2.2',
    requiredUxpVersion: '8.0',
    status: 'partially_compatible',
    supportedFeatures: ['UXP Companion Panel Sync (Offline Local)', 'Theme Profile & Preview'],
    unsupportedFeatures: ['Arbitrary native host UI recoloring']
  }
];

const COMPATIBILITY_AE: ThemeCompatibilityRule[] = [
  {
    appId: 'after-effects',
    minVersion: '26.0',
    maxTestedVersion: '26.0',
    requiredUxpVersion: '9.4',
    status: 'not_tested',
    supportedFeatures: ['Theme Profile & Preview', 'Prefs.txt Safe Inspection'],
    unsupportedFeatures: ['Third-party UXP Panel (AE Beta 27.1+ required)', 'Full host UI recoloring']
  }
];

const ALL_COMPATIBILITY: ThemeCompatibilityRule[] = [
  ...COMPATIBILITY_PS,
  ...COMPATIBILITY_PR,
  ...COMPATIBILITY_AE
];

const BUILT_IN_TS = '2026-12-25T00:00:00.000Z';

function makeTheme(
  id: string,
  name: string,
  description: string,
  category: ThemeDefinition['category'],
  nativeBaseMode: ThemeDefinition['nativeBaseMode'],
  supportedApps: AdobeAppId[],
  palette: ThemeDefinition['palette']
): ThemeDefinition {
  const compat =
    supportedApps.length === 1
      ? supportedApps[0] === 'photoshop'
        ? COMPATIBILITY_PS
        : supportedApps[0] === 'premiere'
        ? COMPATIBILITY_PR
        : COMPATIBILITY_AE
      : ALL_COMPATIBILITY;

  return {
    id,
    schemaVersion: THEME_SCHEMA_VERSION,
    name,
    description,
    author: 'Adobe Theme Studio',
    version: '2.0.0',
    category,
    isBuiltIn: true,
    nativeBaseMode,
    supportedApps,
    palette,
    compatibility: compat,
    createdAt: BUILT_IN_TS,
    updatedAt: BUILT_IN_TS
  };
}

/**
 * Curated helper to build crisp dark + colored-accent presets like the
 * classic pro Photoshop accent packs (with customizable background color!).
 */
function accentPalette(opts: {
  bg: string;
  panel: string;
  secondary: string;
  text?: string;
  muted?: string;
  border?: string;
  accent: string;
  highlight: string;
  selection: string;
  active: string;
  hover: string;
  buttonBg: string;
}): ThemeDefinition['palette'] {
  return {
    mainBackground: opts.bg,
    secondaryBackground: opts.secondary,
    panelBackground: opts.panel,
    toolbarBackground: opts.secondary,
    sidebarBackground: opts.bg,
    textColor: opts.text ?? '#FFFFFF',
    secondaryTextColor: opts.muted ?? '#D1D5DB',
    accentColor: opts.accent,
    selectionColor: opts.selection,
    highlightColor: opts.highlight,
    // Keep structural panel/layer dividers clean neutral dark (no loud colored lines!)
    borderColor: opts.border ?? '#26262C',
    buttonBackground: opts.buttonBg,
    buttonText: opts.text ?? '#FFFFFF',
    hoverColor: opts.hover,
    activeColor: opts.active,
    inputBackground: opts.bg,
    scrollbarColor: opts.accent
  };
}

export const BUILT_IN_THEMES: ThemeDefinition[] = [
  // =========================================================
  // PHOTOSHOP PRESETS (Reference-style crisp UI accents + BG)
  // =========================================================
  makeTheme(
    'ps-neon-red',
    'PS • Red & Obsidian',
    'Deepest black canvas, pure white text, crisp neon-red outlines, buttons, tabs, and scrollbars.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#060608',
      secondary: '#0E0E12',
      panel: '#121216',
      accent: '#FF2442',
      highlight: '#FF5C72',
      selection: '#590D18',
      active: '#D91432',
      hover: '#360B12',
      buttonBg: '#1C0D10'
    })
  ),
  makeTheme(
    'ps-cyber-cyan',
    'PS • Cyber Cyan',
    'Dark charcoal Photoshop UI with electric cyan button strokes, active icons, and scrollbar.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#101214',
      secondary: '#181C20',
      panel: '#1E2227',
      accent: '#00E5D1',
      highlight: '#63FFF1',
      selection: '#0B4A45',
      active: '#00BFA5',
      hover: '#123836',
      buttonBg: '#162526'
    })
  ),
  makeTheme(
    'ps-mint-pulse',
    'PS • Mint Pulse',
    'Neutral dark canvas paired with vibrant mint-green outlines, inputs, and active highlights.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#101311',
      secondary: '#171C19',
      panel: '#1D221F',
      accent: '#6EE787',
      highlight: '#A7F3B5',
      selection: '#1A4726',
      active: '#3FB950',
      hover: '#16351E',
      buttonBg: '#18241C'
    })
  ),
  makeTheme(
    'ps-amber-gold',
    'PS • Amber Gold',
    'Pro studio dark charcoal with bold amber-gold strokes, focus rings, and Pathfinder fills.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#12110E',
      secondary: '#1A1814',
      panel: '#221F1A',
      accent: '#FFB020',
      highlight: '#FFD166',
      selection: '#52360A',
      active: '#E09100',
      hover: '#3B280A',
      buttonBg: '#261F13'
    })
  ),
  makeTheme(
    'ps-electric-violet',
    'PS • Electric Violet',
    'Deep slate Photoshop panels energized with bright violet strokes and active icons.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#100D17',
      secondary: '#181324',
      panel: '#201930',
      accent: '#9D4EDD',
      highlight: '#C77DFF',
      selection: '#3C1B63',
      active: '#7B2CBF',
      hover: '#2B1645',
      buttonBg: '#231736'
    })
  ),
  makeTheme(
    'ps-navy-red',
    'PS • Midnight Navy + Red',
    'Custom deep midnight-blue background with sharp crimson-red UI controls.',
    'dark',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#09111F',
      secondary: '#0F1A2E',
      panel: '#132038',
      accent: '#FF2E4D',
      highlight: '#FF6B81',
      selection: '#4D1422',
      active: '#E11D48',
      hover: '#2D1420',
      buttonBg: '#192236'
    })
  ),

  // =========================================================
  // PREMIERE PRO PRESETS
  // =========================================================
  makeTheme(
    'pr-timeline-crimson',
    'PR • Timeline Crimson',
    'High-contrast dark editing suite with crimson playhead & companion panel accents.',
    'vibrant',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#09090B',
      secondary: '#111114',
      panel: '#18181C',
      accent: '#EF233C',
      highlight: '#FF6B7D',
      selection: '#4F1019',
      active: '#D90429',
      hover: '#331016',
      buttonBg: '#1F1517'
    })
  ),
  makeTheme(
    'pr-cinema-teal',
    'PR • Cinema Teal',
    'Teal-and-graphite color grading vibe tailored for Premiere Pro UXP panels.',
    'dark',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#0A1214',
      secondary: '#111D21',
      panel: '#16252B',
      accent: '#14B8A6',
      highlight: '#5EEAD4',
      selection: '#11423F',
      active: '#0D9488',
      hover: '#123331',
      buttonBg: '#182C30'
    })
  ),
  makeTheme(
    'pr-broadcast-blue',
    'PR • Broadcast Blue',
    'Clean Adobe-native blue accent profile with ultra-dark slate surround.',
    'dark',
    'dark',
    ['premiere'],
    accentPalette({
      bg: '#0B0F17',
      secondary: '#121826',
      panel: '#182033',
      accent: '#3B82F6',
      highlight: '#60A5FA',
      selection: '#1E3A5F',
      active: '#2563EB',
      hover: '#192E4A',
      buttonBg: '#1E293B'
    })
  ),
  makeTheme(
    'pr-studio-amber',
    'PR • Studio Amber',
    'Warm amber timeline aesthetic inspired by theatrical mastering rooms.',
    'minimal',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#100E0B',
      secondary: '#181510',
      panel: '#201C16',
      accent: '#F59E0B',
      highlight: '#FCD34D',
      selection: '#4D3208',
      active: '#D97706',
      hover: '#33230A',
      buttonBg: '#262017'
    })
  ),

  // =========================================================
  // AFTER EFFECTS PRESETS
  // =========================================================
  makeTheme(
    'ae-motion-violet',
    'AE • Motion Violet',
    'Signature After Effects deep-indigo canvas with vivid electric-purple keyframes.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#0A0814',
      secondary: '#120E24',
      panel: '#191430',
      accent: '#A855F7',
      highlight: '#D8B4FE',
      selection: '#3B1B66',
      active: '#9333EA',
      hover: '#2B154A',
      buttonBg: '#221A3D'
    })
  ),
  makeTheme(
    'ae-keyframe-cyan',
    'AE • Keyframe Cyan',
    'Sharp neon-cyan motion graphics profile with zero-glare obsidian backing.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#070C10',
      secondary: '#0E171E',
      panel: '#14202A',
      accent: '#22D3EE',
      highlight: '#67E8F9',
      selection: '#12424F',
      active: '#06B6D4',
      hover: '#10313A',
      buttonBg: '#162833'
    })
  ),
  makeTheme(
    'ae-render-red',
    'AE • Render Red',
    'Aggressive red & black VFX workspace designed for crisp contrast.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#080607',
      secondary: '#120D0F',
      panel: '#191215',
      accent: '#FF1F3D',
      highlight: '#FF6B81',
      selection: '#520E19',
      active: '#E11D48',
      hover: '#330B12',
      buttonBg: '#211316'
    })
  ),
  makeTheme(
    'ae-comp-emerald',
    'AE • Comp Emerald',
    'Calm emerald expression-editor palette with rich charcoal panel depth.',
    'dark',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#07100D',
      secondary: '#0E1C17',
      panel: '#142620',
      accent: '#10B981',
      highlight: '#6EE7B7',
      selection: '#114232',
      active: '#059669',
      hover: '#113026',
      buttonBg: '#162E26'
    })
  ),

  // =========================================================
  // UNIVERSAL PRESETS (All 3 Apps)
  // =========================================================
  makeTheme(
    'midnight-black',
    'Midnight Black',
    'Balanced slate-black universal studio theme with crisp blue focus accents.',
    'dark',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({
      bg: '#0C0E12',
      secondary: '#13161C',
      panel: '#181C24',
      accent: '#3B82F6',
      highlight: '#60A5FA',
      selection: '#1E3A5F',
      active: '#2563EB',
      hover: '#1E2D45',
      buttonBg: '#202632'
    })
  ),
  makeTheme(
    'pure-amoled',
    'Pure AMOLED',
    'True #000000 OLED black canvas with pure white typography and subtle grey borders.',
    'minimal',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({
      bg: '#000000',
      secondary: '#08080A',
      panel: '#0D0D10',
      accent: '#71717A',
      highlight: '#FFFFFF',
      selection: '#27272A',
      active: '#52525B',
      hover: '#1E1E22',
      buttonBg: '#141418'
    })
  ),
  makeTheme(
    'classic-adobe-dark',
    'Classic Adobe Dark',
    'Faithful Creative Cloud charcoal neutral palette with Spectrum blue accents.',
    'dark',
    'dark',
    ['photoshop', 'premiere', 'after-effects'],
    {
      mainBackground: '#1E1E1E',
      secondaryBackground: '#252525',
      panelBackground: '#2C2C2C',
      toolbarBackground: '#232323',
      sidebarBackground: '#242424',
      textColor: '#E8E8E8',
      secondaryTextColor: '#9E9E9E',
      accentColor: '#1473E6',
      selectionColor: '#1D4473',
      highlightColor: '#378EF0',
      borderColor: '#3A3A3A',
      buttonBackground: '#363636',
      buttonText: '#F5F5F5',
      hoverColor: '#424242',
      activeColor: '#0D66D0',
      inputBackground: '#191919',
      scrollbarColor: '#4D4D4D'
    }
  ),
  makeTheme(
    'ps-blood-crimson',
    'PS • Blood Crimson',
    'Pure jet-black Photoshop canvas with razor-sharp blood-red UI controls and white text.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#000000',
      secondary: '#09090B',
      panel: '#0E0E11',
      accent: '#FF0000',
      highlight: '#FF4D4D',
      selection: '#4A0000',
      active: '#CC0000',
      hover: '#2B0000',
      buttonBg: '#160606'
    })
  ),
  makeTheme(
    'ps-toxic-lime',
    'PS • Toxic Lime',
    'Ultra-dark studio charcoal paired with high-visibility neon-lime controls.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#0B0D09',
      secondary: '#12150E',
      panel: '#171B12',
      accent: '#84CC16',
      highlight: '#BEF264',
      selection: '#2C420C',
      active: '#65A30D',
      hover: '#223309',
      buttonBg: '#19210F'
    })
  ),
  makeTheme(
    'pr-ultra-scarlet',
    'PR • Ultra Scarlet',
    'Pure black & pure red timeline label palette built for high-contrast editing.',
    'vibrant',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#030304',
      secondary: '#0B0B0D',
      panel: '#111114',
      accent: '#FF0000',
      highlight: '#FF5252',
      selection: '#520000',
      active: '#CC0000',
      hover: '#330000',
      buttonBg: '#1A0707'
    })
  ),
  makeTheme(
    'ae-inferno-orange',
    'AE • Inferno Orange',
    'Darkest motion-graphics backdrop with blazing orange keyframe accents.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#0B0705',
      secondary: '#140D09',
      panel: '#1C120D',
      accent: '#FF5500',
      highlight: '#FF944D',
      selection: '#4D1A00',
      active: '#CC4400',
      hover: '#331200',
      buttonBg: '#21120B'
    })
  ),
  makeTheme(
    'ps-electric-blue',
    'PS • Electric Blue',
    'Deep midnight canvas with sharp electric-blue UI strokes, active icons, and scrollbar.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#080B12',
      secondary: '#0E1420',
      panel: '#121926',
      accent: '#2563EB',
      highlight: '#60A5FA',
      selection: '#172E5A',
      active: '#1D4ED8',
      hover: '#152544',
      buttonBg: '#141D2E'
    })
  ),
  makeTheme(
    'ps-hot-magenta',
    'PS • Hot Magenta',
    'Ultra-dark charcoal workspace energized with neon magenta controls and crisp white text.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#0C080E',
      secondary: '#140E18',
      panel: '#19111E',
      accent: '#EC4899',
      highlight: '#F472B6',
      selection: '#4D1432',
      active: '#DB2777',
      hover: '#331022',
      buttonBg: '#1F1221'
    })
  ),
  makeTheme(
    'ps-sunset-coral',
    'PS • Sunset Coral',
    'Obsidian matte canvas accented with warm coral-orange controls and focus states.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#0E0908',
      secondary: '#16100E',
      panel: '#1C1412',
      accent: '#F97316',
      highlight: '#FB923C',
      selection: '#4F220A',
      active: '#EA580C',
      hover: '#331708',
      buttonBg: '#221712'
    })
  ),
  makeTheme(
    'ps-ice-white',
    'PS • Ice Monochrome',
    'Minimal pure-black Photoshop UI with razor-sharp crisp white active accents.',
    'minimal',
    'darkest',
    ['photoshop'],
    accentPalette({
      bg: '#050506',
      secondary: '#0D0D10',
      panel: '#131316',
      accent: '#E4E4E7',
      highlight: '#FFFFFF',
      selection: '#2E2E36',
      active: '#A1A1AA',
      hover: '#222228',
      buttonBg: '#1A1A20'
    })
  ),
  makeTheme(
    'pr-neon-violet',
    'PR • Neon Violet',
    'Deep obsidian editing suite with vibrant violet timeline label colors.',
    'vibrant',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#0B0812',
      secondary: '#120E1F',
      panel: '#181229',
      accent: '#8B5CF6',
      highlight: '#C4B5FD',
      selection: '#331E63',
      active: '#7C3AED',
      hover: '#26174A',
      buttonBg: '#1E1636'
    })
  ),
  makeTheme(
    'pr-emerald-cut',
    'PR • Emerald Cut',
    'Low-glare forest obsidian palette with bright emerald timeline clip labels.',
    'dark',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#070F0C',
      secondary: '#0E1A15',
      panel: '#13221C',
      accent: '#10B981',
      highlight: '#6EE7B7',
      selection: '#114231',
      active: '#059669',
      hover: '#103025',
      buttonBg: '#152820'
    })
  ),
  makeTheme(
    'pr-coral-reel',
    'PR • Coral Reel',
    'Modern creator editing look with energetic coral timeline highlights.',
    'vibrant',
    'darkest',
    ['premiere'],
    accentPalette({
      bg: '#0D0908',
      secondary: '#150F0E',
      panel: '#1C1413',
      accent: '#FB7185',
      highlight: '#FDA4AF',
      selection: '#4D1822',
      active: '#E11D48',
      hover: '#331118',
      buttonBg: '#221516'
    })
  ),
  makeTheme(
    'ae-cyber-lime',
    'AE • Cyber Lime',
    'After Effects obsidian backdrop with glowing lime tab and label color palette.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#090C08',
      secondary: '#10160E',
      panel: '#161E13',
      accent: '#A3E635',
      highlight: '#D9F99D',
      selection: '#30450B',
      active: '#84CC16',
      hover: '#233308',
      buttonBg: '#1A2413'
    })
  ),
  makeTheme(
    'ae-gold-motion',
    'AE • Gold Motion',
    'Cinematic dark motion-design profile with rich amber-gold label & tab colors.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#0D0A07',
      secondary: '#15100B',
      panel: '#1D160F',
      accent: '#F59E0B',
      highlight: '#FCD34D',
      selection: '#4F3408',
      active: '#D97706',
      hover: '#332208',
      buttonBg: '#241B10'
    })
  ),
  makeTheme(
    'ae-rose-fx',
    'AE • Rose FX',
    'Dark charcoal VFX workspace accented with luminous rose-pink tabs & labels.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({
      bg: '#0E080C',
      secondary: '#160E14',
      panel: '#1E131B',
      accent: '#F43F5E',
      highlight: '#FDA4AF',
      selection: '#4D1221',
      active: '#E11D48',
      hover: '#330C16',
      buttonBg: '#23131A'
    })
  ),
  makeTheme(
    'graphite-crimson',
    'Graphite Crimson',
    'Clean Stream-Studio-inspired obsidian & red universal palette for all three Adobe apps.',
    'dark',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({
      bg: '#090608',
      secondary: '#130C0F',
      panel: '#1B1115',
      border: '#311E24',
      accent: '#FF2442',
      highlight: '#FF6B81',
      selection: '#4A121E',
      active: '#D90429',
      hover: '#2E0F17',
      buttonBg: '#221217'
    })
  ),
  makeTheme(
    'arctic-frost',
    'Arctic Frost',
    'Cool dark steel-blue universal theme with icy cyan interactive highlights.',
    'minimal',
    'dark',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({
      bg: '#0E141B',
      secondary: '#141D26',
      panel: '#1A2530',
      border: '#263442',
      accent: '#38BDF8',
      highlight: '#7DD3FC',
      selection: '#143C54',
      active: '#0284C7',
      hover: '#193142',
      buttonBg: '#1C2A38'
    })
  ),
  makeTheme(
    'obsidian-gold',
    'Obsidian Gold',
    'Luxury pure-black studio workspace with brushed champagne-gold controls.',
    'dark',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({
      bg: '#080706',
      secondary: '#110F0C',
      panel: '#181511',
      border: '#2E281F',
      accent: '#EAB308',
      highlight: '#FDE047',
      selection: '#47360A',
      active: '#CA8A04',
      hover: '#2E2308',
      buttonBg: '#201B12'
    })
  ),
  makeTheme(
    'cobalt-studio',
    'Cobalt Studio',
    'Classic high-precision dark blue-grey studio suite with vivid cobalt accents.',
    'dark',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({
      bg: '#0A0D14',
      secondary: '#111622',
      panel: '#171E2E',
      border: '#252F45',
      accent: '#6366F1',
      highlight: '#A5B4FC',
      selection: '#242963',
      active: '#4F46E5',
      hover: '#1E234A',
      buttonBg: '#1C2236'
    })
  ),
  makeTheme(
    'ps-emerald-glass',
    'PS • Emerald Glass',
    'Deep slate obsidian Photoshop theme with luminous emerald controls and clean neutral dividers.',
    'dark',
    'darkest',
    ['photoshop'],
    accentPalette({ bg: '#070E0C', secondary: '#0E1916', panel: '#13211D', accent: '#10B981', highlight: '#6EE7B7', selection: '#113F31', active: '#059669', hover: '#102F25', buttonBg: '#162721' })
  ),
  makeTheme(
    'ps-solar-yellow',
    'PS • Solar Yellow',
    'Matte black Photoshop studio with high-visibility electric yellow highlights and strokes.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({ bg: '#0D0C07', secondary: '#16140C', panel: '#1D1B10', accent: '#FACC15', highlight: '#FEF08A', selection: '#4A3D09', active: '#EAB308', hover: '#332A08', buttonBg: '#231F0E' })
  ),
  makeTheme(
    'ps-ruby-glass',
    'PS • Ruby Glass',
    'Apple-style glossy dark ruby Photoshop palette with glowing crimson active controls.',
    'vibrant',
    'darkest',
    ['photoshop'],
    accentPalette({ bg: '#0E0608', secondary: '#180B0E', panel: '#210F14', accent: '#E11D48', highlight: '#FDA4AF', selection: '#4F0E1F', active: '#BE123C', hover: '#360B16', buttonBg: '#241016' })
  ),
  makeTheme(
    'ps-sky-breeze',
    'PS • Sky Breeze',
    'Crisp deep-graphite Photoshop layout energized with clear sky-blue highlights.',
    'dark',
    'dark',
    ['photoshop'],
    accentPalette({ bg: '#0B1117', secondary: '#121C26', panel: '#182431', accent: '#0EA5E9', highlight: '#7DD3FC', selection: '#103D59', active: '#0284C7', hover: '#152F42', buttonBg: '#192938' })
  ),
  makeTheme(
    'pr-cyber-pink',
    'PR • Cyber Pink',
    'Ultra-dark Premiere Pro suite with neon-pink timeline labels and glossy contrast.',
    'vibrant',
    'darkest',
    ['premiere'],
    accentPalette({ bg: '#0D070C', secondary: '#160C15', panel: '#1F111D', accent: '#EC4899', highlight: '#F9A8D4', selection: '#4F1135', active: '#DB2777', hover: '#360E24', buttonBg: '#241221' })
  ),
  makeTheme(
    'pr-arctic-mint',
    'PR • Arctic Mint',
    'Clean cool charcoal editing timeline accented with fresh mint label hues.',
    'minimal',
    'darkest',
    ['premiere'],
    accentPalette({ bg: '#08100F', secondary: '#0F1C1A', panel: '#152623', accent: '#2DD4BF', highlight: '#99F6E4', selection: '#11423C', active: '#14B8A6', hover: '#11332F', buttonBg: '#162B28' })
  ),
  makeTheme(
    'pr-sunset-gold',
    'PR • Sunset Gold',
    'Warm color-suite obsidian base with golden amber timeline clip tinting.',
    'dark',
    'darkest',
    ['premiere'],
    accentPalette({ bg: '#0F0B07', secondary: '#19120B', panel: '#22180E', accent: '#F97316', highlight: '#FDBA74', selection: '#522308', active: '#EA580C', hover: '#361807', buttonBg: '#261A10' })
  ),
  makeTheme(
    'ae-sapphire-glow',
    'AE • Sapphire Glow',
    'Rich deep-navy motion workspace with sapphire tab and 16-label color sync.',
    'dark',
    'darkest',
    ['after-effects'],
    accentPalette({ bg: '#060A14', secondary: '#0D1426', panel: '#131C36', accent: '#3B82F6', highlight: '#93C5FD', selection: '#173063', active: '#2563EB', hover: '#14244A', buttonBg: '#15203B' })
  ),
  makeTheme(
    'ae-prism-aqua',
    'AE • Prism Aqua',
    'Zero-glare obsidian VFX backdrop with prismatic aqua tab colorization.',
    'vibrant',
    'darkest',
    ['after-effects'],
    accentPalette({ bg: '#060E10', secondary: '#0D1A1F', panel: '#12242B', accent: '#06B6D4', highlight: '#67E8F9', selection: '#0E424F', active: '#0891B2', hover: '#0E313B', buttonBg: '#132830' })
  ),
  makeTheme(
    'ae-velvet-purple',
    'AE • Velvet Purple',
    'Signature velvety deep-purple After Effects theme with soft neon highlights.',
    'dark',
    'darkest',
    ['after-effects'],
    accentPalette({ bg: '#0C0714', secondary: '#140D22', panel: '#1C1230', accent: '#C084FC', highlight: '#E9D5FF', selection: '#3B1E66', active: '#A855F7', hover: '#2B164A', buttonBg: '#211536' })
  ),
  makeTheme(
    'apple-obsidian-glass',
    'Apple Obsidian Glass',
    'Clean frosted obsidian glass aesthetic inspired by macOS & Apple Liquid Glass.',
    'minimal',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({ bg: '#0A0A0D', secondary: '#14141A', panel: '#1C1C24', border: '#2C2C38', accent: '#0A84FF', highlight: '#64D2FF', selection: '#143359', active: '#0071E3', hover: '#1E2533', buttonBg: '#23232E' })
  ),
  makeTheme(
    'neon-sakura',
    'Neon Sakura',
    'Midnight charcoal base accented with luminous Japanese sakura pink.',
    'vibrant',
    'darkest',
    ['photoshop', 'premiere', 'after-effects'],
    accentPalette({ bg: '#0F090E', secondary: '#180F16', panel: '#21151E', border: '#33202E', accent: '#FF5C8A', highlight: '#FFA3BD', selection: '#4D1829', active: '#E6396E', hover: '#36131E', buttonBg: '#261722' })
  ),
  makeTheme(
    'light-studio',
    'Light Studio',
    'Clean daylight workspace for bright rooms and editorial typography.',
    'light',
    'lightest',
    ['photoshop', 'premiere', 'after-effects'],
    {
      mainBackground: '#EAECEF',
      secondaryBackground: '#F2F4F7',
      panelBackground: '#FFFFFF',
      toolbarBackground: '#E4E7EC',
      sidebarBackground: '#EEF0F4',
      textColor: '#181C23',
      secondaryTextColor: '#5B6472',
      accentColor: '#E11D48',
      selectionColor: '#FFE4E6',
      highlightColor: '#F43F5E',
      borderColor: '#D0D5DD',
      buttonBackground: '#F2F4F7',
      buttonText: '#181C23',
      hoverColor: '#E4E7EC',
      activeColor: '#FECDD3',
      inputBackground: '#FFFFFF',
      scrollbarColor: '#B8C0CC'
    }
  )
];
