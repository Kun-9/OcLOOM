import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { CanvasPage } from './pages/CanvasPage'

function App() {
  return (
    <BrowserRouter>
      <div className="h-screen flex flex-col bg-gray-950 text-gray-100">
        <nav className="flex items-center gap-6 px-6 py-3 border-b border-gray-800">
          <h1 className="text-lg font-bold text-white">PromptFlow</h1>
          <NavLink to="/" className={({ isActive }) =>
            isActive ? 'text-blue-400' : 'text-gray-400 hover:text-gray-200'
          }>Canvas</NavLink>
          <NavLink to="/skills" className={({ isActive }) =>
            isActive ? 'text-blue-400' : 'text-gray-400 hover:text-gray-200'
          }>Skills</NavLink>
          <NavLink to="/settings" className={({ isActive }) =>
            isActive ? 'text-blue-400' : 'text-gray-400 hover:text-gray-200'
          }>Settings</NavLink>
        </nav>
        <main className="flex-1 overflow-hidden">
          <Routes>
            <Route path="/" element={<CanvasPage />} />
            <Route path="/skills" element={<div className="p-6">Skills</div>} />
            <Route path="/settings" element={<div className="p-6">Settings</div>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
