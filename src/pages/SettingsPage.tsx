import { useState, useEffect } from 'react'
import { apiClient } from '../api/client'

interface AppSettings {
  defaultTone: string
  defaultFormat: string
  defaultLength: string
  theme: 'dark' | 'light'
}

const defaultSettings: AppSettings = {
  defaultTone: 'Professional',
  defaultFormat: 'Markdown',
  defaultLength: 'Concise',
  theme: 'dark',
}

function getSettings(): AppSettings {
  const raw = localStorage.getItem('promptflow:settings')
  return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings
}

function saveSettings(settings: AppSettings) {
  localStorage.setItem('promptflow:settings', JSON.stringify(settings))
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(getSettings)

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const handleExport = async () => {
    const workflows = await apiClient.workflows.list()
    const skills = await apiClient.skills.list()
    const data = { workflows, skills, settings }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `promptflow-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const text = await file.text()
      const data = JSON.parse(text)
      if (data.workflows) {
        for (const wf of data.workflows) await apiClient.workflows.save(wf)
      }
      if (data.skills) {
        for (const sk of data.skills) await apiClient.skills.save(sk)
      }
      if (data.settings) {
        setSettings(data.settings)
      }
      alert('Import complete!')
    }
    input.click()
  }

  const update = (key: keyof AppSettings, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-white mb-6">Settings</h2>

      <section className="mb-8">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Prompt Defaults</h3>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Default Tone</label>
            <input value={settings.defaultTone} onChange={(e) => update('defaultTone', e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Default Format</label>
            <input value={settings.defaultFormat} onChange={(e) => update('defaultFormat', e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Default Length</label>
            <input value={settings.defaultLength} onChange={(e) => update('defaultLength', e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500" />
          </div>
        </div>
      </section>

      <section className="mb-8">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Data</h3>
        <div className="flex gap-3">
          <button onClick={handleExport} className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">
            Export All Data
          </button>
          <button onClick={handleImport} className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm">
            Import Data
          </button>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">About</h3>
        <p className="text-gray-500 text-sm">PromptFlow v1.0.0 — Visual Workflow Prompt Orchestrator</p>
      </section>
    </div>
  )
}
