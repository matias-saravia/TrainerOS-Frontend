import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import './index.css'
import App from './App.tsx'
import { hasStoredSession, isAuthReturn } from './lib/supabase'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,     // 5 min fresh cache
      gcTime: 1000 * 60 * 30,       // 30 min garbage collection
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

const app = (
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>
)

// The home page comes with the landing already in the HTML (vite.prerender.ts).
// A visitor's first render is that same landing, so React takes over the page
// instead of drawing it again. Anyone signing in gets a fresh render: they are
// sent elsewhere, and the landing goes away.
const container = document.getElementById('root')!
if (container.firstElementChild && !hasStoredSession() && !isAuthReturn()) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
