import {
  createAsyncThunk,
  createSelector,
  createSlice,
  configureStore,
  type PayloadAction,
} from '@reduxjs/toolkit'
import { loadPersistedSchema, saveSchemaSnapshot } from './schemaApi'

export type FieldType = 'text' | 'email' | 'select' | 'textarea'

export interface FormField {
  id: string
  label: string
  type: FieldType
  placeholder: string
  required: boolean
  options: string[]
}

export interface FormSchema {
  id: string
  title: string
  description: string
  version: number
  updatedAt: string
  fields: FormField[]
}

interface FormState {
  draft: FormSchema
  saved: FormSchema
  saveStatus: 'idle' | 'saving' | 'error'
  saveError: string | null
  pendingVersion: number | null
}

const createField = (
  id: string,
  label: string,
  type: FieldType,
  placeholder: string,
  required = false,
  options: string[] = [],
): FormField => ({ id, label, type, placeholder, required, options })

export const defaultSchema: FormSchema = {
  id: 'contact-request',
  title: 'Contact request form',
  description: 'A compact intake schema with editable metadata and field rows.',
  version: 1,
  updatedAt: new Date().toISOString(),
  fields: [
    createField('name', 'Full name', 'text', 'Ada Lovelace', true),
    createField('email', 'Email address', 'email', 'ada@example.com', true),
    createField('topic', 'Project topic', 'select', 'Choose a topic', false, [
      'Brand refresh',
      'Landing page',
      'Design system',
    ]),
  ],
}

const persistedSchema = loadPersistedSchema()
const initialSchema = persistedSchema ?? defaultSchema

const createInitialState = (): FormState => ({
  draft: initialSchema,
  saved: initialSchema,
  saveStatus: 'idle',
  saveError: null,
  pendingVersion: null,
})

const persistSchema = createAsyncThunk(
  'form/persistSchema',
  async ({ snapshot }: { snapshot: FormSchema }) => saveSchemaSnapshot(snapshot),
)

const formSlice = createSlice({
  name: 'form',
  initialState: createInitialState(),
  reducers: {
    titleChanged(state, action: PayloadAction<string>) {
      state.draft.title = action.payload
      state.draft.version += 1
      state.draft.updatedAt = new Date().toISOString()
    },
    descriptionChanged(state, action: PayloadAction<string>) {
      state.draft.description = action.payload
      state.draft.version += 1
      state.draft.updatedAt = new Date().toISOString()
    },
    fieldChanged(state, action: PayloadAction<{ id: string; changes: Partial<FormField> }>) {
      const field = state.draft.fields.find((c) => c.id === action.payload.id)
      if (field === undefined) return
      Object.assign(field, action.payload.changes)
      state.draft.version += 1
      state.draft.updatedAt = new Date().toISOString()
    },
    fieldAdded(state) {
      state.draft.fields.push(
        createField(`field-${state.draft.fields.length + 1}`, 'New field', 'text', 'Type something meaningful'),
      )
      state.draft.version += 1
      state.draft.updatedAt = new Date().toISOString()
    },
    fieldRemoved(state, action: PayloadAction<string>) {
      state.draft.fields = state.draft.fields.filter((f) => f.id !== action.payload)
      state.draft.version += 1
      state.draft.updatedAt = new Date().toISOString()
    },
    fieldOptionsChanged(state, action: PayloadAction<{ id: string; options: string[] }>) {
      const field = state.draft.fields.find((c) => c.id === action.payload.id)
      if (field === undefined) return
      field.options = action.payload.options
      state.draft.version += 1
      state.draft.updatedAt = new Date().toISOString()
    },
    draftReset(state) {
      state.draft = state.saved
      state.saveStatus = 'idle'
      state.saveError = null
      state.pendingVersion = null
    },
  },
  extraReducers(builder) {
    builder
      .addCase(persistSchema.pending, (state, action) => {
        state.saveStatus = 'saving'
        state.saveError = null
        state.pendingVersion = action.meta.arg.snapshot.version
      })
      .addCase(persistSchema.fulfilled, (state, action) => {
        if (state.pendingVersion !== action.payload.version) return
        state.saved = action.payload
        state.saveStatus = 'idle'
        state.saveError = null
        state.pendingVersion = null
      })
      .addCase(persistSchema.rejected, (state, action) => {
        if (state.pendingVersion !== action.meta.arg?.snapshot.version) return
        state.draft = state.saved
        state.saveStatus = 'error'
        state.saveError = action.error.message ?? 'Unable to save schema.'
        state.pendingVersion = null
      })
  },
})

export const formActions = formSlice.actions

export const store = configureStore({
  reducer: { form: formSlice.reducer },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const selectFormState = (state: RootState) => state.form
export const selectDraftSchema = createSelector(selectFormState, (f) => f.draft)
export const selectSavedSchema = createSelector(selectFormState, (f) => f.saved)
export const selectSaveStatus = createSelector(selectFormState, (f) => f.saveStatus)
export const selectSaveError = createSelector(selectFormState, (f) => f.saveError)
export const selectFieldCount = createSelector(selectDraftSchema, (s) => s.fields.length)
export const selectRequiredCount = createSelector(selectDraftSchema, (s) =>
  s.fields.filter((f) => f.required).length,
)
export const selectPreviewFields = createSelector(selectDraftSchema, (s) => s.fields)
export const selectSchemaSummary = createSelector(selectDraftSchema, (s) => ({
  title: s.title,
  description: s.description,
  updatedAt: s.updatedAt,
  fieldCount: s.fields.length,
  requiredCount: s.fields.filter((f) => f.required).length,
}))

export { persistSchema }
