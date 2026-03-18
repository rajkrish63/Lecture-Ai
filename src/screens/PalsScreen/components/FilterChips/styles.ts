import {StyleSheet} from 'react-native';
import {Theme} from '../../../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outline,
    },
    scrollContent: {
      paddingHorizontal: 16,
      gap: 8,
    },
    chip: {
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      borderRadius: 20,
      height: 36,
    },
    activeChip: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    chipText: {
      fontSize: 13,
      fontWeight: '500',
      color: theme.colors.onSurfaceVariant,
    },
    activeChipText: {
      color: theme.colors.onPrimary,
      fontWeight: '700',
    },
  });
