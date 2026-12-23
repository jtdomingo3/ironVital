export interface ThemeTokens {
  isDark: boolean;
  colors: {
    background: string;
    surface: string;
    surfaceElevated: string;
    surfaceSoft: string;
    surfaceEmerald: string;
    primary: string; // Deep Steel Emerald #0F4C3A
    primaryLight: string; // Accessible emerald accent for text/icons on dark
    primaryStrong: string;
    accent: string; // Burnished Amber #D97706
    accentBright: string;
    accentSoft: string;
    danger: string;
    dangerSoft: string;
    success: string;
    successSoft: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    textOnPrimary: string;
    textOnAccent: string;
    border: string;
    borderStrong: string;
    overlay: string;
    // Vector animator palette
    mat: string;
    matEdge: string;
    propMetal: string;
    propMetalDark: string;
    propWood: string;
    propBench: string;
    figureBody: string;
    figureLimbBack: string;
    figureHead: string;
    figureAccent: string;
    arrow: string;
    // Chart palette
    chartVolume: string;
    chartStrength: string;
    chartNutrition: string;
    chartSleep: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    full: number;
  };
  typography: {
    hero: number;
    title: number;
    heading: number;
    body: number;
    label: number;
    caption: number;
  };
}

const baseSpacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
const baseRadius = { sm: 8, md: 12, lg: 18, xl: 24, full: 999 };
const baseTypography = { hero: 32, title: 24, heading: 18, body: 15, label: 13, caption: 11 };

// Default: Obsidian Slate (#121619) Dark Mode
export const darkTheme: ThemeTokens = {
  isDark: true,
  colors: {
    background: '#121619',
    surface: '#1A2024',
    surfaceElevated: '#222A30',
    surfaceSoft: '#151B1F',
    surfaceEmerald: '#112B23',
    primary: '#0F4C3A',
    primaryLight: '#34D399',
    primaryStrong: '#0B3A2C',
    accent: '#D97706',
    accentBright: '#F59E0B',
    accentSoft: '#2E210F',
    danger: '#EF4444',
    dangerSoft: '#331719',
    success: '#10B981',
    successSoft: '#102A22',
    text: '#F2F5F4',
    textSecondary: '#A8B5BC',
    textMuted: '#72828A',
    textOnPrimary: '#F6F8F7',
    textOnAccent: '#121619',
    border: '#273137',
    borderStrong: '#38464F',
    overlay: 'rgba(6, 9, 11, 0.78)',
    mat: '#19362C',
    matEdge: '#2E7D63',
    propMetal: '#9BA9B2',
    propMetalDark: '#475560',
    propWood: '#6E5A44',
    propBench: '#2D3840',
    figureBody: '#E8F0EE',
    figureLimbBack: '#7A918B',
    figureHead: '#F6F8F7',
    figureAccent: '#F59E0B',
    arrow: '#F59E0B',
    chartVolume: '#1F8A68',
    chartStrength: '#F59E0B',
    chartNutrition: '#34D399',
    chartSleep: '#60A5FA',
  },
  spacing: baseSpacing,
  radius: baseRadius,
  typography: baseTypography,
};

// Crisp Light Mode Option (#F6F8F7)
export const lightTheme: ThemeTokens = {
  isDark: false,
  colors: {
    background: '#F6F8F7',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#ECF1EE',
    surfaceEmerald: '#E2EFEA',
    primary: '#0F4C3A',
    primaryLight: '#0F4C3A',
    primaryStrong: '#0B3A2C',
    accent: '#D97706',
    accentBright: '#B45309',
    accentSoft: '#FEF3DC',
    danger: '#C2410C',
    dangerSoft: '#FCEBE4',
    success: '#047857',
    successSoft: '#E2F5EE',
    text: '#121619',
    textSecondary: '#47555B',
    textMuted: '#6B7A80',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#FFFFFF',
    border: '#D5DEE0',
    borderStrong: '#B5C4C8',
    overlay: 'rgba(18, 22, 25, 0.56)',
    mat: '#B9DDD0',
    matEdge: '#0F4C3A',
    propMetal: '#47555B',
    propMetalDark: '#1E2930',
    propWood: '#8B6F4E',
    propBench: '#37444A',
    figureBody: '#121619',
    figureLimbBack: '#5A6D73',
    figureHead: '#0F4C3A',
    figureAccent: '#D97706',
    arrow: '#D97706',
    chartVolume: '#0F4C3A',
    chartStrength: '#D97706',
    chartNutrition: '#047857',
    chartSleep: '#2563EB',
  },
  spacing: baseSpacing,
  radius: baseRadius,
  typography: baseTypography,
};
