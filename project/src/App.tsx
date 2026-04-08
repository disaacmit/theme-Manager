import { memo, useEffect, useMemo, useRef, type CSSProperties, type ChangeEvent } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useParams,
} from 'react-router-dom'
import { persistSchema, type AppDispatch, type FormField, formActions, selectDraftSchema, selectFieldCount, selectPreviewFields, selectRequiredCount, selectSaveError, selectSaveStatus, selectSchemaSummary } from './store'
import { useThemeDispatch, useThemePresetOptions, useThemeSelector, useThemeState } from './themeContext'
import './App.css'

function App() {
  const theme = useThemeState()

  const shellStyle = useMemo(
    () =>
      ({
        '--app-background': theme.background,
        '--app-surface': theme.surface,
        '--app-accent': theme.accent,
        '--app-accent-soft': theme.accentSoft,
        '--app-text': theme.text,
        '--app-border': theme.border,
      }) as CSSProperties,
    [theme],
  )

  return (
    <div className="app-shell" style={shellStyle}>
      <header className="topbar">
        <div>
          <p className="eyebrow">WELCOME</p>
          <h1>Theme Manager &amp; Form Builder</h1>
        </div>
        <nav className="topnav" aria-label="Primary">
          <NavLink to="/theme">Theme manager</NavLink>
          <NavLink to="/builder/edit">Form builder</NavLink>
          <NavLink to="/builder/preview">Preview</NavLink>
        </nav>
      </header>

      <main className="page-grid">
        <Routes>
          <Route path="/" element={<Navigate to="/theme" replace />} />
          <Route path="/theme" element={<ThemeExercisePage />} />
          <Route path="/builder/:mode" element={<BuilderRoute />} />
          <Route path="*" element={<Navigate to="/theme" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function BuilderRoute() {
  const params = useParams<{ mode: string }>()
  const mode = params.mode === 'preview' ? 'preview' : 'edit'
  return <FormBuilderPage mode={mode} />
}

/* ─── Theme Exercise Page ────────────────────── */

const SWATCH_GRADIENTS: Record<string, string> = {
  rose: 'linear-gradient(135deg, #fce4ec, #9e2a4a)',
  sage: 'linear-gradient(135deg, #c8e6c9, #3d6b4f)',
  slate: 'linear-gradient(135deg, #1a2233, #6c8cff)',
}

function ThemeExercisePage() {
  const theme = useThemeState()
  const dispatch = useThemeDispatch()
  const presetOptions = useThemePresetOptions()
  const accent = useThemeSelector((state) => state.accent)
  const surface = useThemeSelector((state) => state.surface)
  const presetId = useThemeSelector((state) => state.presetId)

  return (
    <section className="exercise-layout theme-layout">
      <article className="panel hero-panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Exercise A</p>
            <h2>Split read and dispatch contexts</h2>
          </div>
          <RenderBadge label="theme shell" />
        </div>

        <p className="lede">
          <strong>ThemeReadContext</strong> carries the current theme snapshot through an
          external store, while <strong>ThemeDispatchContext</strong> stays referentially stable
          for controls. The selector hook keeps consumers focused on the slice they request.
        </p>

        <div className="preset-grid">
          {presetOptions.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={presetId === preset.id ? 'preset-card active' : 'preset-card'}
              onClick={() => dispatch.setPreset(preset.id)}
            >
              <span
                className="preset-swatch"
                style={{ background: SWATCH_GRADIENTS[preset.id] }}
              />
              <span>
                <strong>{preset.title}</strong>
                <small>{preset.description}</small>
              </span>
            </button>
          ))}
        </div>
      </article>

      <div className="stack">
        <article className="panel theme-preview">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Selector demo</p>
              <h2>Focused consumers</h2>
            </div>
            <RenderBadge label="selector cards" />
          </div>

          <div className="token-grid">
            <TokenCard label="Accent" value={accent} accent={accent} />
            <TokenCard label="Surface" value={surface} accent={theme.accent} />
            <TokenCard label="Preset" value={theme.presetId} accent={theme.accent} />
          </div>
        </article>

        <article className="panel explanation-panel">
          <p className="panel-kicker">Trade-off</p>
          <h2>Why this structure holds up</h2>
          <ul className="decision-list">
            <li>
              Split contexts let action dispatchers stay stable, so a control bar can avoid
              repainting when the theme changes.
            </li>
            <li>
              The selector hook reads only the token a child needs, which scales better than a
              single broad context value.
            </li>
            <li>
              This approach is a little more infrastructure than plain context, but it makes the
              optimization explicit and testable.
            </li>
          </ul>
        </article>
      </div>
    </section>
  )
}

/* ─── Form Builder Page ──────────────────────── */

function FormBuilderPage({ mode }: { mode: 'edit' | 'preview' }) {
  const dispatch = useDispatch<AppDispatch>()
  const draft = useSelector(selectDraftSchema)
  const fieldCount = useSelector(selectFieldCount)
  const requiredCount = useSelector(selectRequiredCount)
  const saveStatus = useSelector(selectSaveStatus)
  const saveError = useSelector(selectSaveError)
  const summary = useSelector(selectSchemaSummary)
  const previewFields = useSelector(selectPreviewFields)
  const didMountRef = useRef(false)

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true
      return
    }
    const timeoutId = window.setTimeout(() => {
      void dispatch(persistSchema({ snapshot: draft }))
    }, 450)
    return () => { window.clearTimeout(timeoutId) }
  }, [dispatch, draft])

  return (
    <section className="exercise-layout builder-layout">
      <article className="panel builder-main">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Exercise B</p>
            <h2>Redux schema with routed edit and preview modes</h2>
          </div>
          <div className="mode-switch" aria-label="Builder mode">
            <NavLink to="/builder/edit">Edit</NavLink>
            <NavLink to="/builder/preview">Preview</NavLink>
          </div>
        </div>

        <div className="summary-row">
          <Metric label="Fields" value={fieldCount} />
          <Metric label="Required" value={requiredCount} />
          <Metric label="Save" value={saveStatus === 'saving' ? 'Saving\u2026' : saveStatus === 'error' ? 'Retry needed' : 'Synced'} />
        </div>

        <div className="schema-meta">
          <label>
            <span>Schema title</span>
            <input
              value={draft.title}
              onChange={(e) => dispatch(formActions.titleChanged(e.target.value))}
              disabled={mode === 'preview'}
            />
          </label>
          <label>
            <span>Description</span>
            <textarea
              value={draft.description}
              onChange={(e) => dispatch(formActions.descriptionChanged(e.target.value))}
              disabled={mode === 'preview'}
              rows={4}
            />
          </label>
        </div>

        {mode === 'edit' ? (
          <div className="editor-grid">
            <section className="editor-column">
              <div className="column-heading">
                <h3>Field editor</h3>
                <button type="button" onClick={() => dispatch(formActions.fieldAdded())}>
                  + Add field
                </button>
              </div>
              <div className="field-list">
                {draft.fields.map((field) => (
                  <FieldEditor key={field.id} field={field} />
                ))}
              </div>
            </section>

            <aside className="editor-column">
              <h3>Persistence</h3>
              <p>
                Edits update the draft immediately, then a debounced optimistic save writes the
                snapshot to local storage. If the write fails, the slice can roll back to the last
                committed version.
              </p>
              <div className={saveStatus === 'error' ? 'status-chip error' : 'status-chip'}>
                {saveStatus === 'saving'
                  ? '\u23F3 Saving latest draft\u2026'
                  : saveStatus === 'error'
                    ? '\u274C Save failed'
                    : '\u2713 Draft synced'}
              </div>
              {saveError !== null ? <p className="error-copy">{saveError}</p> : null}
              <button
                type="button"
                className="secondary-button"
                onClick={() => dispatch(formActions.draftReset())}
              >
                Revert to saved schema
              </button>
            </aside>
          </div>
        ) : (
          <div className="preview-shell">
            <div className="preview-card">
              <p className="preview-kicker">Live preview</p>
              <h3>{summary.title}</h3>
              <p>{summary.description}</p>
              <div className="preview-grid">
                {previewFields.map((field) => (
                  <PreviewField key={field.id} field={field} />
                ))}
              </div>
            </div>
            <aside className="design-notes">
              <h3>Design decisions</h3>
              <ul className="decision-list">
                <li>Redux owns the schema because the draft, saved snapshot, and save state are tightly coupled.</li>
                <li>Route state drives edit vs preview, so the mode is bookmarkable and shares cleanly.</li>
                <li>Memoized selectors and memoized field rows keep unrelated edits from repainting the whole builder.</li>
              </ul>
            </aside>
          </div>
        )}
      </article>
    </section>
  )
}

/* ─── Field Editor ───────────────────────────── */

const FieldEditor = memo(function FieldEditor({ field }: { field: FormField }) {
  const dispatch = useDispatch<AppDispatch>()

  const updateField = (changes: Partial<FormField>) => {
    dispatch(formActions.fieldChanged({ id: field.id, changes }))
  }

  return (
    <div className="field-card">
      <div className="field-card-head">
        <strong>{field.label}</strong>
        <button type="button" onClick={() => dispatch(formActions.fieldRemoved(field.id))}>
          Remove
        </button>
      </div>

      <label>
        <span>Label</span>
        <input value={field.label} onChange={(e) => updateField({ label: e.target.value })} />
      </label>

      <div className="field-row">
        <label>
          <span>Type</span>
          <select value={field.type} onChange={(e) => updateField({ type: e.target.value as FormField['type'] })}>
            <option value="text">Text</option>
            <option value="email">Email</option>
            <option value="select">Select</option>
            <option value="textarea">Textarea</option>
          </select>
        </label>
        <label>
          <span>Required</span>
          <select
            value={field.required ? 'yes' : 'no'}
            onChange={(e) => updateField({ required: e.target.value === 'yes' })}
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
      </div>

      <label>
        <span>Placeholder</span>
        <input value={field.placeholder} onChange={(e) => updateField({ placeholder: e.target.value })} />
      </label>

      {field.type === 'select' ? <OptionEditor fieldId={field.id} options={field.options} /> : null}
    </div>
  )
})

function OptionEditor({ fieldId, options }: { fieldId: string; options: string[] }) {
  const dispatch = useDispatch<AppDispatch>()

  const updateOptions = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const nextOptions = event.target.value
      .split('\n')
      .map((o) => o.trim())
      .filter(Boolean)
    dispatch(formActions.fieldOptionsChanged({ id: fieldId, options: nextOptions }))
  }

  return (
    <label>
      <span>Options, one per line</span>
      <textarea value={options.join('\n')} onChange={updateOptions} rows={4} />
    </label>
  )
}

/* ─── Preview Field ──────────────────────────── */

function PreviewField({ field }: { field: FormField }) {
  return (
    <label className="preview-field">
      <span>
        {field.label}
        {field.required ? ' *' : ''}
      </span>
      {field.type === 'select' ? (
        <select defaultValue="">
          <option value="" disabled>{field.placeholder}</option>
          {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea defaultValue="" placeholder={field.placeholder} rows={4} />
      ) : (
        <input type={field.type === 'email' ? 'email' : 'text'} placeholder={field.placeholder} />
      )}
    </label>
  )
}

/* ─── Small components ───────────────────────── */

function TokenCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  const renderCount = useRenderCount()
  return (
    <article className="token-card" style={{ borderColor: accent }}>
      <span className="token-label">{label}</span>
      <strong>{value}</strong>
      <small>Render #{renderCount}</small>
    </article>
  )
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

function RenderBadge({ label }: { label: string }) {
  const renderCount = useRenderCount()
  return (
    <span className="render-badge">
      {label} · render {renderCount}
    </span>
  )
}

function useRenderCount() {
  const countRef = useRef(0)
  countRef.current += 1
  return countRef.current
}

export default App
