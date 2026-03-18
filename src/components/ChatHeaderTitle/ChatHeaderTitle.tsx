import React, {useContext} from 'react';
import {Image, TouchableOpacity, View} from 'react-native';
import {observer} from 'mobx-react';
import {Text} from 'react-native-paper';

import {createStyles} from './styles';
import {chatSessionStore, modelStore} from '../../store';
import {L10nContext} from '../../utils';
import {useTheme} from '../../hooks';

export const ChatHeaderTitle: React.FC = observer(() => {
  const l10n = useContext(L10nContext);
  const activeSessionId = chatSessionStore.activeSessionId;
  const activeSession = chatSessionStore.sessions.find(
    session => session.id === activeSessionId,
  );
  const activeModel = modelStore.activeModel;
  const theme = useTheme();
  const styles = createStyles(theme);

  const title = activeSession?.title || l10n.components.chatHeaderTitle.defaultTitle;

  return (
    <View
      testID="header-title"
      style={styles.container}>
      <View style={styles.textContainer}>
        <Text variant="titleLarge" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>
    </View>
  );
});
