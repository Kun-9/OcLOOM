import { createHashRouter, RouterProvider, NavLink, Outlet, Navigate } from 'react-router-dom'
import { CanvasPage } from './pages/CanvasPage'
import { LibraryPage } from './pages/LibraryPage'
import { SettingsPage } from './pages/SettingsPage'

function Layout() {
  return (
    <div className="h-screen flex flex-col bg-[--color-surface] text-[--color-text-primary]">
      <nav className="flex items-center gap-1 px-4 h-11 border-b border-[--color-border-subtle] bg-[--color-surface]">
        <span className="text-sm font-semibold tracking-tight mr-6 text-[--color-text-primary]">
          Oc<span className="text-[--color-accent]">Loom</span>
        </span>
        <NavLink to="/" end className={({ isActive }) =>
          `px-3 py-1.5 text-xs font-medium tracking-wide uppercase transition-colors ${isActive ? 'text-[--color-text-primary] bg-[--color-surface-raised]' : 'text-[--color-text-muted] hover:text-[--color-text-secondary]'}`
        }>Canvas</NavLink>
        <NavLink to="/library" className={({ isActive }) =>
          `px-3 py-1.5 text-xs font-medium tracking-wide uppercase transition-colors ${isActive ? 'text-[--color-text-primary] bg-[--color-surface-raised]' : 'text-[--color-text-muted] hover:text-[--color-text-secondary]'}`
        }>Library</NavLink>
        <NavLink to="/settings" className={({ isActive }) =>
          `px-3 py-1.5 text-xs font-medium tracking-wide uppercase transition-colors ${isActive ? 'text-[--color-text-primary] bg-[--color-surface-raised]' : 'text-[--color-text-muted] hover:text-[--color-text-secondary]'}`
        }>Settings</NavLink>
      </nav>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}

const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <CanvasPage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'skills', element: <Navigate to="/library" replace /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
