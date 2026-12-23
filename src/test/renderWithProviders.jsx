import { render } from '@testing-library/react';
import { AppProviders } from '../app/AppProviders';
import { createAppStore } from '../app/store';
import { createAppQueryClient } from '../app/queryClient';
import App from '../App';

export function renderApp({
  initialEntries = ['/'],
  initialSession = null,
  store = createAppStore(),
  queryClient = createAppQueryClient(),
} = {}) {
  return {
    store,
    queryClient,
    ...render(
      <AppProviders
        store={store}
        queryClient={queryClient}
        initialEntries={initialEntries}
        initialSession={initialSession}
      >
        <App />
      </AppProviders>
    ),
  };
}
