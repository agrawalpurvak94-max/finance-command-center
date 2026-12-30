import { Suspense, lazy, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppShell } from '@/layouts/AppShell'
import { RouteSkeleton, type RouteSkeletonVariant } from '@/components/RouteSkeleton'

const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Transactions = lazy(() => import('@/pages/Transactions'))
const Statements = lazy(() => import('@/pages/Statements'))
const StatementExplorer = lazy(() => import('@/pages/StatementExplorer'))
const StatementAnalytics = lazy(() => import('@/pages/StatementAnalytics'))
const Merchants = lazy(() => import('@/pages/Merchants'))
const Categories = lazy(() => import('@/pages/Categories'))
const Clients = lazy(() => import('@/pages/Clients'))
const CreditCards = lazy(() => import('@/pages/CreditCards'))
const Analytics = lazy(() => import('@/pages/Analytics'))
const Credentials = lazy(() => import('@/pages/Credentials'))
const NotFound = lazy(() => import('@/pages/NotFound'))
// Outside AppShell: a link sent to someone who does not have the app yet.
const Install = lazy(() => import('@/pages/Install'))

/**
 * "Financial Accounts" (/accounts) was folded into the unified Account
 * Statements page (/credit-cards) — this keeps any bookmarked/external
 * link working (compatibility redirect) rather than 404ing, while the
 * sidebar item itself is gone (see lib/navigation.ts). Preserves the query
 * string (e.g. ?clientId=…) across the redirect.
 */
function AccountsRedirect() {
  const location = useLocation()
  return <Navigate to={`/credit-cards${location.search}`} replace />
}

const queryClient = new QueryClient()

/**
 * Suspense sits inside the shell, so the sidebar and top bar never blank out
 * while a page chunk loads. The key forces a fresh fallback on navigation
 * (router updates are transitions, which would otherwise hold the old page).
 */
function page(key: string, variant: RouteSkeletonVariant, element: ReactNode) {
  return (
    <Suspense key={key} fallback={<RouteSkeleton variant={variant} />}>
      {element}
    </Suspense>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="install" element={page('install', 'split', <Install />)} />
          <Route element={<AppShell />}>
            <Route index element={page('dashboard', 'dashboard', <Dashboard />)} />
            <Route path="clients" element={page('clients', 'summary-table', <Clients />)} />
            <Route path="accounts" element={<AccountsRedirect />} />
            <Route path="credit-cards" element={page('credit-cards', 'cards', <CreditCards />)} />
            <Route path="transactions" element={page('transactions', 'table', <Transactions />)} />
            <Route
              path="statements"
              element={page('statements', 'summary-table', <Statements />)}
            />
            <Route
              path="statements/explorer"
              element={page('statement-explorer', 'table', <StatementExplorer />)}
            />
            <Route
              path="statements/analytics"
              element={page('statement-analytics', 'analytics', <StatementAnalytics />)}
            />
            <Route
              path="statements/:statementId"
              element={page('statement-explorer', 'table', <StatementExplorer />)}
            />
            <Route
              path="categories"
              element={page('categories', 'summary-table', <Categories />)}
            />
            <Route path="merchants" element={page('merchants', 'summary-table', <Merchants />)} />
            <Route path="analytics" element={page('analytics', 'analytics', <Analytics />)} />
            <Route path="credentials" element={page('credentials', 'split', <Credentials />)} />
            <Route path="*" element={page('not-found', 'table', <NotFound />)} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
