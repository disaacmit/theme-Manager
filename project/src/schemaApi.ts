import type { FormSchema } from './store'

const STORAGE_KEY = 'themebuilder.schema'

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })

export function loadPersistedSchema() {
  const rawValue = window.localStorage.getItem(STORAGE_KEY)
  if (rawValue === null) return null
  try {
    return JSON.parse(rawValue) as FormSchema
  } catch {
    return null
  }
}

export async function saveSchemaSnapshot(snapshot: FormSchema) {
  await delay(420)
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  return snapshot
}
