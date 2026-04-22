import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { get, set, del } from 'idb-keyval'
import { AuthProvider } from '@/lib/AuthProvider'
import { initNativePlatform } from '@/lib/nativePlatform'
import App from './app/App'
import './styles/index.css'

void initNativePlatform();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 1,
      // Required for persistence to pick up queries on reload.
      gcTime: 1000 * 60 * 60 * 24, // 24h
    },
  },
});

// IndexedDB-backed persister. Survives page reloads, works offline. The
// maxAge + buster below guarantee cached data is bounded and invalidated on
// new deploys, so this is additive, not behavior-changing for fresh loads.
const idbPersister = createAsyncStoragePersister({
  storage: {
    getItem: (key) => get<string>(key).then((v) => v ?? null),
    setItem: (key, value) => set(key, value),
    removeItem: (key) => del(key),
  },
  key: 'planitdamnit-query-cache-v1',
  throttleTime: 1000,
});

// Build-time buster so a new deploy invalidates stale cached queries.
const buster = import.meta.env.VITE_BUILD_ID ?? String(import.meta.env.MODE);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: idbPersister,
          maxAge: 1000 * 60 * 60 * 24, // 24h
          buster,
          dehydrateOptions: {
            shouldDehydrateQuery: (query) =>
              query.state.status === 'success',
          },
        }}
      >
        <AuthProvider>
          <App />
        </AuthProvider>
      </PersistQueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
