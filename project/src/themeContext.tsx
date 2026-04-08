import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

export type ThemePresetId = 'rose' | 'sage' | 'slate'

export interface ThemeState {
  presetId: ThemePresetId
  surface: string
  accent: string
  accentSoft: string
  text: string
  background: string
  border: string
}

type ThemeListener = () => void

export interface ThemeStore {
  getState: () => ThemeState
  setPreset: (presetId: ThemePresetId) => void
  subscribe: (listener: ThemeListener) => () => void
}

type ThemeDispatch = {
  setPreset: (presetId: ThemePresetId) => void
}

export const ThemeReadContext = createContext<ThemeStore | null>(null)
export const ThemeDispatchContext = createContext<ThemeDispatch | null>(null)

const THEME_PRESETS: Record<ThemePresetId, ThemeState> = {
  rose: {
    presetId: 'rose',
    surface: '#fdf6f0',
    accent: '#9e2a4a',
    accentSoft: 'rgba(158, 42, 74, 0.10)',
    text: '#2b1a1e',
    background: '#fefbf8',
    border: 'rgba(43, 26, 30, 0.13)',
  },
  sage: {
    presetId: 'sage',
    surface: '#f4f7f2',
    accent: '#3d6b4f',
    accentSoft: 'rgba(61, 107, 79, 0.10)',
    text: '#1a2b1e',
    background: '#fafcf9',
    border: 'rgba(26, 43, 30, 0.12)',
  },
  slate: {
    presetId: 'slate',
    surface: '#14181f',
    accent: '#6c8cff',
    accentSoft: 'rgba(108, 140, 255, 0.14)',
    text: '#e8ecf4',
    background: '#0d1017',
    border: 'rgba(232, 236, 244, 0.11)',
  },
}

const createThemeStore = (initialPreset: ThemePresetId): ThemeStore => {
  let currentState = THEME_PRESETS[initialPreset]
  const listeners = new Set<ThemeListener>()

  const notify = () => {
    listeners.forEach((listener) => listener())
  }

  return {
    getState: () => currentState,
    setPreset: (presetId) => {
      const nextState = THEME_PRESETS[presetId]
      if (nextState === currentState) return
      currentState = nextState
      notify()
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<ThemeStore | null>(null)

  if (storeRef.current === null) {
    storeRef.current = createThemeStore('rose')
  }

  const dispatchValue = useMemo<ThemeDispatch>(
    () => ({
      setPreset: (presetId) => { storeRef.current?.setPreset(presetId) },
    }),
    [],
  )

  return (
    <ThemeReadContext.Provider value={storeRef.current}>
      <ThemeDispatchContext.Provider value={dispatchValue}>
        {children}
      </ThemeDispatchContext.Provider>
    </ThemeReadContext.Provider>
  )
}

export function useThemeDispatch() {
  const context = useContext(ThemeDispatchContext)
  if (context === null) throw new Error('useThemeDispatch must be used within ThemeProvider')
  return context
}

export function useThemeSelector<T>(selector: (state: ThemeState) => T) {
  const store = useContext(ThemeReadContext)
  if (store === null) throw new Error('useThemeSelector must be used within ThemeProvider')
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getState()),
  )
}

export function useThemeState() {
  return useThemeSelector((state) => state)
}

export function useThemePresetOptions() {
  return useMemo(
    () => [
      { id: 'rose' as const, title: 'Rosewood', description: 'Blush tones on warm linen, grounded by a deep wine accent.' },
      { id: 'sage' as const, title: 'Sage Field', description: 'Earthy greens on chalk, with a mossy undertone.' },
      { id: 'slate' as const, title: 'Ink & Slate', description: 'Deep charcoal base with electric blue-violet sparks.' },
    ],
    [],
  )
}
