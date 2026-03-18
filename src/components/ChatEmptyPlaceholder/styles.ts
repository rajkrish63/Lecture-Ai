import {StyleSheet} from 'react-native';
import {Theme} from '../../utils/types';

export const createStyles = ({theme}: {theme: Theme}) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 40,
      backgroundColor: theme.colors.background,
    },
    textGroup: {
      alignItems: 'center',
      marginTop: 40,
      marginBottom: 40,
    },
    title: {
      color: theme.colors.onSurface,
      textAlign: 'center',
      fontSize: 32,
      fontFamily: 'Inter-Bold',
      letterSpacing: -1,
      marginBottom: 12,
    },
    description: {
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      fontSize: 16,
      fontFamily: 'Inter-Medium',
      lineHeight: 24,
      maxWidth: 280,
    },
    button: {
      borderRadius: 100,
      backgroundColor: theme.colors.primary,
      elevation: 0,
    },
    buttonContent: {
      height: 56,
      paddingHorizontal: 24,
    },
    buttonLabel: {
      fontSize: 16,
      fontFamily: 'Inter-Bold',
      color: theme.colors.background,
    },
    logo: {
      width: 120,
      height: 120,
    },
  });
