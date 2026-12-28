import React from 'react';
import {
  render as baseRender,
  RenderOptions,
} from '@testing-library/react-native';
import {Provider as PaperProvider} from 'react-native-paper';

import {l10n} from '../src/locales';
import {L10nContext} from '../src/utils';

const Providers = ({children}: {children: React.ReactNode}) => (
  <L10nContext.Provider value={l10n.en}>
    <PaperProvider>{children}</PaperProvider>
  </L10nContext.Provider>
);

export * from '@testing-library/react-native';

export const render = (ui: React.ReactElement, options?: RenderOptions) =>
  baseRender(ui, {wrapper: Providers, ...options});
