import type { Workflow, Skill } from '../types'

export interface ApiClient {
  workflows: {
    list(): Promise<Workflow[]>
    get(id: string): Promise<Workflow | null>
    save(workflow: Workflow): Promise<Workflow>
    delete(id: string): Promise<void>
  }
  skills: {
    list(): Promise<Skill[]>
    get(id: string): Promise<Skill | null>
    save(skill: Skill): Promise<Skill>
    delete(id: string): Promise<void>
  }
}

function createLocalStorageClient(): ApiClient {
  const getStore = <T>(key: string): T[] => {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  }

  const setStore = <T>(key: string, data: T[]) => {
    localStorage.setItem(key, JSON.stringify(data))
  }

  return {
    workflows: {
      async list() {
        return getStore<Workflow>('promptflow:workflows')
      },
      async get(id) {
        const all = getStore<Workflow>('promptflow:workflows')
        return all.find((w) => w.id === id) ?? null
      },
      async save(workflow) {
        const all = getStore<Workflow>('promptflow:workflows')
        const idx = all.findIndex((w) => w.id === workflow.id)
        const now = new Date().toISOString()
        const updated = { ...workflow, updatedAt: now, createdAt: workflow.createdAt || now }
        if (idx >= 0) {
          all[idx] = updated
        } else {
          all.push(updated)
        }
        setStore('promptflow:workflows', all)
        return updated
      },
      async delete(id) {
        const all = getStore<Workflow>('promptflow:workflows')
        setStore('promptflow:workflows', all.filter((w) => w.id !== id))
      },
    },
    skills: {
      async list() {
        return getStore<Skill>('promptflow:skills')
      },
      async get(id) {
        const all = getStore<Skill>('promptflow:skills')
        return all.find((s) => s.id === id) ?? null
      },
      async save(skill) {
        const all = getStore<Skill>('promptflow:skills')
        const idx = all.findIndex((s) => s.id === skill.id)
        if (idx >= 0) {
          all[idx] = skill
        } else {
          all.push(skill)
        }
        setStore('promptflow:skills', all)
        return skill
      },
      async delete(id) {
        const all = getStore<Skill>('promptflow:skills')
        setStore('promptflow:skills', all.filter((s) => s.id !== id))
      },
    },
  }
}

export const apiClient: ApiClient = createLocalStorageClient()
