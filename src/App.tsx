import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { CanvasPage } from './pages/CanvasPage'
import { SkillsPage } from './pages/SkillsPage'
import { SettingsPage } from './pages/SettingsPage'

function App() {
  return (
    <BrowserRouter>
      <div className="h-screen flex flex-col bg-[--color-surface] text-[--color-text-primary]">
        <nav className="flex items-center gap-1 px-4 h-11 border-b border-[--color-border-subtle] bg-[--color-surface]">
          <span className="text-sm font-semibold tracking-tight mr-6 text-[--color-text-primary]">
            prompt<span className="text-[--color-accent]">flow</span>
          </span>
          <NavLink to="/" className={({ isActive }) =>
            `px-3 py-1.5 text-xs font-medium tracking-wide uppercase transition-colors ${isActive ? 'text-[--color-text-primary] bg-[--color-surface-raised]' : 'text-[--color-text-muted] hover:text-[--color-text-secondary]'}`
          }>Canvas</NavLink>
          <NavLink to="/skills" className={({ isActive }) =>
            `px-3 py-1.5 text-xs font-medium tracking-wide uppercase transition-colors ${isActive ? 'text-[--color-text-primary] bg-[--color-surface-raised]' : 'text-[--color-text-muted] hover:text-[--color-text-secondary]'}`
          }>Skills</NavLink>
          <NavLink to="/settings" className={({ isActive }) =>
            `px-3 py-1.5 text-xs font-medium tracking-wide uppercase transition-colors ${isActive ? 'text-[--color-text-primary] bg-[--color-surface-raised]' : 'text-[--color-text-muted] hover:text-[--color-text-secondary]'}`
          }>Settings</NavLink>
        </nav>
        <main className="flex-1 overflow-hidden">
          <Routes>
            <Route path="/" element={<CanvasPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
