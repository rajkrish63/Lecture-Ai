import React, {useContext} from 'react';
import {observer} from 'mobx-react-lite';
import {Text} from 'react-native-paper';

import {uiStore} from '../../store';
import {Dialog} from './Dialog';
import {L10nContext} from '../../utils';

export const PerformanceWarningDialog: React.FC = observer(() => {
  const l10n = useContext(L10nContext);
  const {performanceWarning} = uiStore;

  if (!performanceWarning) {
    return null;
  }

  return (
    <Dialog
      visible={performanceWarning.visible}
      onDismiss={() => uiStore.resolvePerformanceWarning(false)}
      title={l10n.memory.alerts.multimodalWarningTitle}
      dismissable={false}
      titleStyle={{
        fontSize: 24,
        fontWeight: '900',
        textAlign: 'center',
        marginTop: 10,
      }}
      contentStyle={{
        alignItems: 'center',
        paddingBottom: 10,
      }}
      actionsStyle={{
        justifyContent: 'center',
        paddingBottom: 20,
      }}
      actions={[
        {
          label: l10n.memory.alerts.continue,
          onPress: () => uiStore.resolvePerformanceWarning(true),
          mode: 'contained',
        },
      ]}>
      <Text variant="bodyMedium" style={{textAlign: 'center', fontSize: 16}}>
        {l10n.memory.alerts.multimodalWarningMessage}
      </Text>
    </Dialog>
  );
});
