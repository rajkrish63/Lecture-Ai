import {StyleSheet} from 'react-native';

import {MessageType, Theme} from '../../utils/types';

export const styles = ({
  currentUserIsAuthor,
  message,
  roundBorder,
  theme,
}: {
  currentUserIsAuthor: boolean;
  message: MessageType.Any;
  roundBorder: boolean;
  theme: Theme;
}) => {
  return StyleSheet.create({
    contentContainer: {
      backgroundColor: currentUserIsAuthor
        ? theme.colors.authorBubbleBackground
        : 'transparent',
      borderRadius: theme.borders.messageBorderRadius,
      paddingHorizontal: currentUserIsAuthor ? 16 : 0,
      paddingVertical: 12,
      borderWidth: 0,
      overflow: 'hidden',
      marginBottom: 8,
    },
    dateHeader0: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 32,
      marginTop: 16,
    },
    dateHeaderContainer: {
      textAlign: 'right',
      paddingBottom: 12,
      marginTop: -8,
      marginLeft: 20,
      flexDirection: 'row',
      alignItems: 'center',
    },
    dateHeader: {
      color: theme.colors.textSecondary,
      fontSize: 10,
    },
    iconContainer: {
      marginRight: 5,
      color: theme.colors.textSecondary,
      fontSize: 16,
    },
  });
};
