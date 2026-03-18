import {StyleSheet} from 'react-native';
import {Theme} from '../../utils/types';

export const createStyles = ({theme}: {theme: Theme}) =>
  StyleSheet.create({
    sheetContainer: {
      backgroundColor: theme.colors.background,
      flex: 1,
    },
    listContent: {
      paddingHorizontal: 16,
      paddingTop: 8,
    },
    listItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      marginBottom: 12,
      borderRadius: 16,
      backgroundColor: '#18181B', // Card-like background
      borderWidth: 1,
      borderColor: '#27272A', // Zinc-800 border
    },
    activeListItem: {
      backgroundColor: theme.colors.primary + '15', // 15% opacity primary
      borderColor: theme.colors.primary,
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: '#27272A', // Zinc-800
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 16,
    },
    itemContent: {
      flex: 1,
      justifyContent: 'center',
    },
    itemTextContent: {
      flex: 1,
    },
    settingsButton: {
      padding: 8,
      marginLeft: 8,
    },
    itemTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
      marginBottom: 4,
    },
    activeItemTitle: {
      color: theme.colors.primary,
    },
    itemSubtitle: {
      fontSize: 13,
      color: '#A1A1AA', // Zinc-400
    },
    activeItemSubtitle: {
      color: theme.colors.primary,
      opacity: 0.8,
    },
    scrollviewContainer: {
      paddingBottom: theme.spacing.default,
    },
    tabList: {
      flexGrow: 0,
    },
  });
