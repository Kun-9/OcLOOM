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
      <h2 className="text-sm font-semibold text-[--color-text-primary] uppercase tracking-[0.15em] mb-6">Settings</h2>

      <section className="mb-8">
        <h3 className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.15em] mb-4">Prompt Defaults</h3>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.1em] block mb-1.5">Default Tone</label>
            <input value={settings.defaultTone} onChange={(e) => update('defaultTone', e.target.value)}
              className="w-full bg-[--color-surface] border border-[--color-border] rounded-sm px-3 py-2 text-xs text-[--color-text-primary] focus:outline-none focus:border-[--color-accent] font-sans transition-colors" />
          </div>
          <div>
            <label className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.1em] block mb-1.5">Default Format</label>
            <input value={settings.defaultFormat} onChange={(e) => update('defaultFormat', e.target.value)}
              className="w-full bg-[--color-surface] border border-[--color-border] rounded-sm px-3 py-2 text-xs text-[--color-text-primary] focus:outline-none focus:border-[--color-accent] font-sans transition-colors" />
          </div>
          <div>
            <label className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.1em] block mb-1.5">Default Length</label>
            <input value={settings.defaultLength} onChange={(e) => update('defaultLength', e.target.value)}
              className="w-full bg-[--color-surface] border border-[--color-border] rounded-sm px-3 py-2 text-xs text-[--color-text-primary] focus:outline-none focus:border-[--color-accent] font-sans transition-colors" />
          </div>
        </div>
      </section>

      <section className="mb-8">
        <h3 className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.15em] mb-4">Data</h3>
        <div className="flex gap-2">
          <button onClick={handleExport} className="px-3 py-1.5 rounded-sm bg-[--color-accent] hover:opacity-90 text-white text-[10px] font-medium tracking-wide uppercase transition-opacity">
            Export All
          </button>
          <button onClick={handleImport} className="px-3 py-1.5 rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] text-[10px] font-medium tracking-wide uppercase transition-colors border border-[--color-border]">
            Import
          </button>
        </div>
      </section>

      <section>
        <h3 className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.15em] mb-4">About</h3>
        <p className="text-[--color-text-muted] text-[10px] font-mono">PromptFlow v1.0.0 — Visual Workflow Prompt Orchestrator</p>
      </section>
    </div>
  )
}
