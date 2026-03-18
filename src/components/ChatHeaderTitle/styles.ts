import {StyleSheet} from 'react-native';
import {Theme} from '../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
    },
    textContainer: {
      flexDirection: 'column',
      justifyContent: 'center',
      flexShrink: 1,
    },
    title: {
      color: theme.colors.onBackground,
      fontSize: 22,
      fontFamily: 'Inter-Bold',
      letterSpacing: -0.5,
    },
    subtitle: {
      display: 'none',
    },
  });
