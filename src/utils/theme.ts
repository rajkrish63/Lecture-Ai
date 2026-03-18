import {
  MD3DarkTheme,
  DefaultTheme as PaperLightTheme,
  configureFonts,
} from 'react-native-paper';

import {MD3BaseColors, SemanticColors, Theme} from './types';
import {withOpacity, stateLayerOpacity} from './colorUtils';

// MD3 key colors (seed colors)
const md3BaseColors: Partial<MD3BaseColors> = {
  primary: '#7DD3FC', // Soft Blue Accent
  secondary: '#111111', // Deep Gray
  tertiary: '#A1A1AA', // Zinc gray
  error: '#FF4C4C',
};

enum AppTheme {
  Light = 'light',
  Dark = 'dark',
  X1 = 'x1',
}

const createBaseColors = (appTheme: AppTheme): MD3BaseColors => {
  const baseTheme = appTheme === AppTheme.Dark ? MD3DarkTheme : PaperLightTheme;

  if (appTheme === AppTheme.Dark) {
    return {
      ...baseTheme.colors,
      primary: '#10A37F',
      onPrimary: '#FFFFFF',
      primaryContainer: '#0E8468',
      onPrimaryContainer: '#D1FAE5',
      secondary: '#2F2F2F',
      onSecondary: '#FFFFFF',
      secondaryContainer: '#171717',
      onSecondaryContainer: '#E5E5E5',
      tertiary: '#C8BFFF',
      onTertiary: '#3A00B6',
      tertiaryContainer: '#532DFF',
      onTertiaryContainer: '#E5DEFF',
      error: '#FFB4AB',
      onError: '#690005',
      errorContainer: '#93000A',
      onErrorContainer: '#FFDAD6',
      background: '#000000', // Pure Black
      onBackground: '#FFFFFF',
      surface: '#0A0A0A', // Deep Surface
      onSurface: '#FFFFFF',
      surfaceVariant: '#111111',
      onSurfaceVariant: '#A1A1AA',
      outline: '#2A2A2A',
      outlineVariant: '#1A1A1A',
      surfaceDisabled: withOpacity('#0A0A0A', 0.12),
      onSurfaceDisabled: withOpacity('#FFFFFF', 0.38),
      inverseSurface: '#FFFFFF',
      inverseOnSurface: '#000000',
      inversePrimary: '#7DD3FC',
      inverseSecondary: '#111111',
      shadow: '#000000',
      scrim: 'rgba(0, 0, 0, 0.7)',
      backdrop: 'rgba(0, 0, 0, 0.9)',
    };
  } else if (appTheme === AppTheme.X1) {
    // Keeping X1 as is for now
    return {
      primary: 'rgb(37,99,235)',
      onPrimary: 'rgb(255, 255, 255)',
      primaryContainer: 'rgb(219, 225, 255)',
      onPrimaryContainer: 'rgb(0, 23, 75)',
      secondary: 'rgb(109, 59, 215)',
      onSecondary: 'rgb(255, 255, 255)',
      secondaryContainer: 'rgb(233, 221, 255)',
      onSecondaryContainer: 'rgb(35, 0, 92)',
      tertiary: 'rgb(249,115,22)',
      onTertiary: 'rgb(255, 255, 255)',
      tertiaryContainer: 'rgb(255, 219, 202)',
      onTertiaryContainer: 'rgb(52, 17, 0)',
      error: 'rgb(186, 26, 26)',
      onError: 'rgb(255, 255, 255)',
      errorContainer: 'rgb(255, 218, 214)',
      onErrorContainer: 'rgb(65, 0, 2)',
      background: 'rgb(254, 251, 255)',
      onBackground: 'rgb(27, 27, 31)',
      surface: 'rgb(254, 251, 255)',
      onSurface: 'rgb(27, 27, 31)',
      surfaceVariant: 'rgb(226, 226, 236)',
      onSurfaceVariant: 'rgb(69, 70, 79)',
      outline: 'rgb(117, 118, 128)',
      outlineVariant: 'rgb(197, 198, 208)',
      shadow: 'rgb(0, 0, 0)',
      scrim: 'rgb(0, 0, 0)',
      inverseSurface: 'rgb(48, 48, 52)',
      inverseOnSurface: 'rgb(242, 240, 244)',
      inversePrimary: 'rgb(180, 197, 255)',
      inverseSecondary: 'rgb(208, 188, 255)',
      elevation: {
        level0: 'transparent',
        level1: 'rgb(241, 243, 253)',
        level2: 'rgb(234, 238, 252)',
        level3: 'rgb(226, 233, 251)',
        level4: 'rgb(224, 231, 251)',
        level5: 'rgb(218, 228, 250)',
      },
      surfaceDisabled: 'rgba(27, 27, 31, 0.12)',
      onSurfaceDisabled: 'rgba(27, 27, 31, 0.38)',
      backdrop: 'rgba(46, 48, 56, 0.4)',
    };
  }

  return {
    ...baseTheme.colors,
    primary: '#10A37F',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D1FAE5',
    onPrimaryContainer: '#064E3B',
    secondary: '#2F2F2F',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#F7F7F8',
    onSecondaryContainer: '#2F2F2F',
    tertiary: '#7B61FF',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#E5DEFF',
    onTertiaryContainer: '#170067',
    error: '#FF4C4C',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#410002',
    background: '#FFFFFF',
    onBackground: '#171717',
    surface: '#FFFFFF',
    onSurface: '#171717',
    surfaceVariant: '#F7F7F8',
    onSurfaceVariant: '#44474E',
    outline: '#E5E5E5',
    outlineVariant: '#C4C6D0',
    surfaceDisabled: withOpacity('#171717', 0.12),
    onSurfaceDisabled: withOpacity('#171717', 0.38),
    inverseSurface: '#2F3033',
    inverseOnSurface: '#F1F0F4',
    inversePrimary: '#10A37F',
    inverseSecondary: '#2F2F2F',
    shadow: '#000000',
    scrim: 'rgba(0, 0, 0, 0.25)',
    backdrop: 'rgba(0, 0, 0, 0.4)',
  };
};

const createSemanticColors = (
  baseColors: MD3BaseColors,
  isDark: boolean,
): SemanticColors => ({
  // Surface variants
  surfaceContainerHighest: isDark
    ? withOpacity(baseColors.surface, 0.22)
    : withOpacity(baseColors.primary, 0.05),
  surfaceContainerHigh: isDark
    ? withOpacity(baseColors.surface, 0.16)
    : withOpacity(baseColors.primary, 0.03),
  surfaceContainer: isDark
    ? withOpacity(baseColors.surface, 0.12)
    : withOpacity(baseColors.primary, 0.02),
  surfaceContainerLow: isDark
    ? withOpacity(baseColors.surface, 0.08)
    : withOpacity(baseColors.primary, 0.01),
  surfaceContainerLowest: isDark
    ? withOpacity(baseColors.surface, 0.04)
    : baseColors.surface,
  surfaceDim: isDark
    ? withOpacity(baseColors.surface, 0.06)
    : withOpacity(baseColors.primary, 0.06),
  surfaceBright: isDark
    ? withOpacity(baseColors.surface, 0.24)
    : baseColors.surface,

  border: withOpacity(baseColors.onSurface, 0.05),
  placeholder: withOpacity(baseColors.onSurface, 0.3),
  text: baseColors.onBackground,
  textSecondary: withOpacity(baseColors.onSurface, 0.5),
  inverseText: baseColors.inverseOnSurface,
  inverseTextSecondary: withOpacity(baseColors.inverseOnSurface, 0.5),

  // Interactive states
  stateLayerOpacity: 0.12,
  hoverStateOpacity: stateLayerOpacity.hover,
  pressedStateOpacity: stateLayerOpacity.pressed,
  draggedStateOpacity: stateLayerOpacity.dragged,
  focusStateOpacity: stateLayerOpacity.focus,

  // Menu specific
  menuBackground: isDark ? '#2a2a2a' : baseColors.surface,
  menuBackgroundDimmed: withOpacity(baseColors.surface, 0.9),
  menuBackgroundActive: withOpacity(baseColors.primary, 0.08),
  menuSeparator: withOpacity(baseColors.primary, 0.5),
  menuGroupSeparator: isDark
    ? withOpacity('#FFFFFF', 0.08)
    : withOpacity('#000000', 0.08),
  menuText: baseColors.onSurface,
  menuDangerText: baseColors.error,

  // Message specific
  authorBubbleBackground: isDark ? '#111111' : '#E5E5E5',
  receivedMessageDocumentIcon: baseColors.primary,
  sentMessageDocumentIcon: baseColors.onSurface,
  userAvatarImageBackground: 'transparent',
  userAvatarNameColors: ['#7DD3FC', '#A1A1AA', '#FFFFFF'],
  searchBarBackground: isDark ? '#111111' : 'rgba(118, 118, 128, 0.12)',

  // Thinking bubble specific
  thinkingBubbleBackground: isDark ? '#0A0A0A' : '#f0f5fa',
  thinkingBubbleText: isDark ? '#7DD3FC' : '#0a5999',
  thinkingBubbleBorder: isDark ? '#2A2A2A' : 'rgba(10, 89, 153, 0.4)',
  thinkingBubbleShadow: 'transparent',
  thinkingBubbleChevronBackground: isDark ? '#111111' : 'rgba(10, 89, 153, 0.1)',
  thinkingBubbleChevronBorder: isDark ? '#2A2A2A' : 'rgba(10, 89, 153, 0.2)',

  bgStatusActive: '#7DD3FC',
  bgStatusIdle: '#2A2A2A',

  btnPrimaryBg: isDark ? '#111111' : '#F9FAFB',
  btnPrimaryBorder: isDark ? '#2A2A2A' : '#E5E7EB',
  btnPrimaryText: isDark ? '#FFFFFF' : '#111827',

  btnReadyBg: isDark ? '#0A0A0A' : '#ECFDF5',
  btnReadyBorder: isDark ? '#7DD3FC' : '#BBF7D0',
  btnReadyText: isDark ? '#7DD3FC' : '#047857',

  btnDownloadBg: isDark ? '#111111' : '#F9FAFB',
  btnDownloadBorder: isDark ? '#2A2A2A' : '#E5E7EB',
  btnDownloadText: isDark ? '#FFFFFF' : '#111827',

  iconModelTypeText: isDark ? '#93c5fd' : '#3b82f6',
  iconModelTypeVision: isDark ? '#c4b5fd' : '#9810fa',
  iconModelTypeAudio: isDark ? '#fdba74' : '#f97316',
});

export const fontStyles = {
  regular: {fontFamily: 'Inter-Regular'},
  medium: {fontFamily: 'Inter-Medium'},
  bold: {fontFamily: 'Inter-Bold'},
  thin: {fontFamily: 'Inter-Thin'},
  light: {fontFamily: 'Inter-Light'},
  semibold: {fontFamily: 'Inter-SemiBold'},
  extraBold: {fontFamily: 'Inter-ExtraBold'},
};

const baseFontVariants = configureFonts({
  config: {...fontStyles.regular},
});

const customVariants = {
  // Add custom variants:
  bold: {
    ...baseFontVariants.bodyMedium,
    ...fontStyles.bold,
  },
  medium: {
    ...baseFontVariants.bodyMedium,
    ...fontStyles.medium,
  },
  thin: {
    ...baseFontVariants.bodyMedium,
    ...fontStyles.thin,
  },
  light: {
    ...baseFontVariants.bodyMedium,
    ...fontStyles.light,
  },
  semibold: {
    ...baseFontVariants.bodyMedium,
    ...fontStyles.semibold,
  },
} as const;

const configuredFonts = configureFonts({
  config: {
    ...baseFontVariants,
    ...customVariants,
    displayMedium: {
      ...baseFontVariants.displayMedium,
      ...fontStyles.bold,
    },
    titleSmall: {
      ...baseFontVariants.titleSmall,
      ...fontStyles.medium,
    },
  },
});

const createTheme = (appTheme: AppTheme): Theme => {
  const baseTheme = appTheme === AppTheme.Dark ? MD3DarkTheme : PaperLightTheme;
  const baseColors = createBaseColors(appTheme);
  const semanticColors = createSemanticColors(
    baseColors,
    appTheme === AppTheme.Dark,
  );

  return {
    ...baseTheme,
    colors: {
      ...baseColors,
      ...semanticColors,
    },
    borders: {
      inputBorderRadius: 32,
      messageBorderRadius: 16,
      default: 28,
    },
    fonts: {
      ...baseTheme.fonts,
      ...configuredFonts,
      titleMediumLight: {
        ...fontStyles.regular,
        fontSize: 16,
        lineHeight: 22,
      },
      dateDividerTextStyle: {
        ...fontStyles.extraBold,
        color: baseColors.onSurface,
        fontSize: 12,
        lineHeight: 16,
        opacity: 0.4,
      },
      emptyChatPlaceholderTextStyle: {
        color: baseColors.onSurface,
        fontSize: 16,
        lineHeight: 24,
        ...fontStyles.medium,
      },
      inputTextStyle: {
        fontSize: 16,
        lineHeight: 24,
        ...fontStyles.medium,
      },
      receivedMessageBodyTextStyle: {
        color: baseColors.onPrimary,
        fontSize: 16,
        lineHeight: 24,
        ...fontStyles.medium,
      },
      receivedMessageCaptionTextStyle: {
        color: baseColors.onSurfaceVariant,
        fontSize: 12,
        lineHeight: 16,
        ...fontStyles.medium,
      },
      receivedMessageLinkDescriptionTextStyle: {
        color: baseColors.onPrimary,
        fontSize: 14,
        lineHeight: 20,
        ...fontStyles.regular,
      },
      receivedMessageLinkTitleTextStyle: {
        color: baseColors.onPrimary,
        fontSize: 16,
        lineHeight: 22,
        ...fontStyles.extraBold,
      },
      sentMessageBodyTextStyle: {
        color: baseColors.onSurface,
        fontSize: 16,
        lineHeight: 24,
        ...fontStyles.medium,
      },
      sentMessageCaptionTextStyle: {
        color: baseColors.onSurfaceVariant,
        fontSize: 12,
        lineHeight: 16,
        ...fontStyles.medium,
      },
      sentMessageLinkDescriptionTextStyle: {
        color: baseColors.onSurface,
        fontSize: 14,
        lineHeight: 20,
        ...fontStyles.regular,
      },
      sentMessageLinkTitleTextStyle: {
        color: baseColors.onSurface,
        fontSize: 16,
        lineHeight: 22,
        ...fontStyles.extraBold,
      },
      userAvatarTextStyle: {
        color: baseColors.onSurface,
        fontSize: 12,
        lineHeight: 16,
        ...fontStyles.extraBold,
      },
      userNameTextStyle: {
        fontSize: 12,
        lineHeight: 16,
        ...fontStyles.extraBold,
      },
    },
    insets: {
      messageInsetsHorizontal: 20,
      messageInsetsVertical: 10,
    },
    spacing: {
      default: 16,
    },
    icons: {},
  };
};

export const lightTheme = createTheme(AppTheme.Light);
export const darkTheme = createTheme(AppTheme.Dark);
export const x1Theme = createTheme(AppTheme.X1);
