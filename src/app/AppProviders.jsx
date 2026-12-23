import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { createAppStore } from './store';
import { createAppQueryClient } from './queryClient';

const defaultStore = createAppStore();
const defaultQueryClient = createAppQueryClient();

export function AppProviders({
  children,
  store = defaultStore,
  queryClient = defaultQueryClient,
  initialEntries,
  initialSession = null,
}) {
  const RouterWrapper = initialEntries ? (
    <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
  ) : (
    <BrowserRouter>{children}</BrowserRouter>
  );

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialSession={initialSession}>
          {RouterWrapper}
        </AuthProvider>
      </QueryClientProvider>
    </Provider>
  );
}
