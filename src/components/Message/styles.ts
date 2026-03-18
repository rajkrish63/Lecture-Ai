import {StyleSheet} from 'react-native';

import {MessageType, Theme} from '../../utils/types';

const styles = ({
  currentUserIsAuthor,
  message,
  messageWidth,
  roundBorder,
  theme,
}: {
  currentUserIsAuthor: boolean;
  message: MessageType.DerivedAny;
  messageWidth: number;
  roundBorder: boolean;
  theme: Theme;
}) =>
  StyleSheet.create({
    container: {
      alignItems: 'flex-end',
      alignSelf: currentUserIsAuthor ? 'flex-end' : 'flex-start',
      justifyContent: !currentUserIsAuthor ? 'flex-end' : 'flex-start',
      flex: 1,
      flexDirection: 'row',
      marginBottom: message.type === 'dateHeader' ? 0 : (currentUserIsAuthor ? 6 : 4 + message.offset),
      marginTop: currentUserIsAuthor ? 6 : 0,
      marginLeft: currentUserIsAuthor ? 60 : 20,
      marginRight: currentUserIsAuthor ? 12 : 0,
    },
    contentContainer: {
      backgroundColor:
        !currentUserIsAuthor || message.type === 'image'
          ? theme.colors.secondary
          : '#1f1f1f',
      borderBottomLeftRadius: 18,
      borderBottomRightRadius: 18,
      borderColor: 'transparent',
      borderRadius: 18,
      overflow: 'hidden',
    },
    dateHeader: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 32,
      marginTop: 16,
    },
    pressable: {
      maxWidth: currentUserIsAuthor ? '80%' : messageWidth,
    },
  });

export default styles;
