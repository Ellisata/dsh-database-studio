/**
 * Thing-model sources and dictionary view. Pure draft, payload and preview
 * rules live in thing-model-logic.js; this module owns state and rendering.
 */

import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { React, h, useState, useEffect, useRef } from './runtime.js'
import { T, errorMessage, nextCopyName } from './utils.js'
import { callApi } from './api.js'
import { confirmDialog } from './host-adapter.js'
import { useLeaveGuard } from './use-leave-guard.js'
import {
  THING_MODEL_MAPPING_FIELDS,
  THING_MODEL_SCRIPT_EXAMPLE,
  dictionaryPreviewRows,
  thingModelPreviewRows,
  thingSourceDraft,
  thingSourceDraftFrom,
  thingSourcePayload,
} from './thing-model-logic.js'
import { Icon, Spinner, Banner, EmptyState, Field } from './ui.js'

export function ThingModelsView({ data, onRefresh, t, setLeaveGuard }) {
  const sources = Array.isArray(data.thingSources) ? data.thingSources : []
  const connections = Array.isArray(data.connections) ? data.connections : []
  const dictionaries = Array.isArray(data.dictionaries) ? data.dictionaries : []
  const [mode, setMode] = useState('list')
  const [editingId, setEditingId] = useState(null)
  const [copyingFrom, setCopyingFrom] = useState(null)
  const [draft, setDraft] = useState(() => thingSourceDraft())
  const baselineRef = useRef(JSON.stringify(thingSourceDraft()))
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [syncChoices, setSyncChoices] = useState({})
  const [syncingId, setSyncingId] = useState(null)
  const [expandedDicts, setExpandedDicts] = useState({})
  const dirty = mode === 'form' && JSON.stringify(draft) !== baselineRef.current

  useLeaveGuard(setLeaveGuard, dirty, T(t, 'tm.unsavedConfirm'))
  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash])

  const openAdd = () => {
    const next = thingSourceDraft()
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditingId(null)
    setCopyingFrom(null)
    setMode('form')
    setTestResult(null)
    setError('')
    setFlash('')
    setConfirmDeleteId(null)
    setShowKey(false)
  }
  const openEdit = (source) => {
    const next = thingSourceDraftFrom(source)
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditingId(source.id)
    setCopyingFrom(null)
    setMode('form')
    setTestResult(null)
    setError('')
    setFlash('')
    setConfirmDeleteId(null)
    setShowKey(false)
  }
  const openCopy = (source) => {
    const next = {
      ...thingSourceDraftFrom(source),
      name: nextCopyName(source.name, sources.map((item) => item.name), t),
      apiKey: '',
      hasApiKey: false,
      clearApiKey: false,
    }
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditingId(null)
    setCopyingFrom({ id: source.id, name: source.name, hasApiKey: Boolean(source.hasApiKey) })
    setMode('form')
    setTestResult(null)
    setError('')
    setFlash('')
    setConfirmDeleteId(null)
    setShowKey(false)
  }
  const updateDraft = (patch) => {
    setDraft((previous) => ({ ...previous, ...patch }))
    setTestResult(null)
    setError('')
  }
  const updateMapping = (key, value) => {
    setDraft((previous) => ({ ...previous, mapping: { ...previous.mapping, [key]: value } }))
    setTestResult(null)
    setError('')
  }
  const changeAuthType = (authType) => {
    setDraft((previous) => ({
      ...previous,
      authType,
      clearApiKey: authType === 'none' ? previous.clearApiKey : false,
    }))
    setTestResult(null)
    setError('')
  }
  const closeForm = () => {
    if (dirty && !confirmDialog(T(t, 'tm.unsavedConfirm'))) return
    setMode('list')
    setEditingId(null)
    setCopyingFrom(null)
    setError('')
    setTestResult(null)
  }
  const buildPayload = () => thingSourcePayload(draft, editingId, t, copyingFrom ? copyingFrom.id : '')

  const runFormTest = async () => {
    setError('')
    setTestResult(null)
    let payload
    try {
      payload = buildPayload()
    } catch (err) {
      setError(errorMessage(err))
      return
    }
    setTesting(true)
    try {
      const result = await callApi(RPC_ACTIONS.THING_SOURCES_TEST, payload)
      setTestResult({ kind: 'ok', data: result })
    } catch (err) {
      setTestResult({ kind: 'error', message: errorMessage(err) })
    } finally {
      setTesting(false)
    }
  }
  const save = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    setError('')
    let payload
    try {
      payload = buildPayload()
    } catch (err) {
      setError(errorMessage(err))
      return
    }
    setSaving(true)
    try {
      const saved = await callApi(RPC_ACTIONS.THING_SOURCES_SAVE, payload)
      setMode('list')
      setEditingId(null)
      setCopyingFrom(null)
      setTestResult(null)
      setFlash(T(t, 'tm.savedMessage', { name: saved.name }))
      await onRefresh().catch(() => {})
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  const removeSource = async (source) => {
    setError('')
    try {
      await callApi(RPC_ACTIONS.THING_SOURCES_DELETE, { id: source.id })
      setConfirmDeleteId(null)
      setFlash(T(t, 'tm.deletedMessage'))
      await onRefresh().catch(() => {})
    } catch (err) {
      setConfirmDeleteId(null)
      setError(errorMessage(err))
    }
  }
  const refreshList = async () => {
    setRefreshing(true)
    setError('')
    try { await onRefresh() } catch (err) { setError(errorMessage(err)) } finally { setRefreshing(false) }
  }
  const syncDictionary = async (connection) => {
    const dictionary = dictionaries.find((item) => item.connectionId === connection.id)
    const sourceId = syncChoices[connection.id]
      || (dictionary && sources.some((source) => source.id === dictionary.sourceId) ? dictionary.sourceId : '')
      || (sources[0] ? sources[0].id : '')
    if (!sourceId) {
      setError(T(t, 'tm.dict.noSources'))
      return
    }
    const source = sources.find((item) => item.id === sourceId)
    if (!source) {
      setError(T(t, 'tm.dict.noSources'))
      return
    }
    const confirmKey = dictionary ? 'tm.dict.syncConfirm' : 'tm.dict.syncConfirmNew'
    if (!confirmDialog(T(t, confirmKey, { source: source.name, connection: connection.name }))) return
    setSyncingId(connection.id)
    setError('')
    setFlash('')
    try {
      const result = await callApi(RPC_ACTIONS.THING_SOURCES_SYNC, { sourceId, connectionId: connection.id })
      setFlash(T(t, 'tm.dict.syncDone', {
        models: result.modelCount, properties: result.propertyCount, connection: connection.name,
      }))
      await onRefresh().catch(() => {})
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSyncingId(null)
    }
  }
  const clearDictionary = async (connection) => {
    if (!confirmDialog(T(t, 'tm.dict.confirmClear', { connection: connection.name }))) return
    setError('')
    try {
      await callApi(RPC_ACTIONS.DICTIONARIES_DELETE, { connectionId: connection.id })
      setFlash(T(t, 'tm.dict.cleared', { connection: connection.name }))
      await onRefresh().catch(() => {})
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (mode === 'form') {
    const hasStoredSecret = Boolean(draft.hasApiKey)
    const preview = testResult && testResult.kind === 'ok'
      ? thingModelPreviewRows(testResult.data.thingModels, 60) : null
    const authOptions = ['none', 'bearer', 'apiKeyHeader', 'apiKeyQuery']
    const paginationOptions = ['none', 'page', 'cursor']
    return h('section', { className: 'tsSection' },
      h('div', { className: 'tsSectionHead' },
        h('div', null,
          h('button', { type: 'button', className: 'ts-backBtn', onClick: closeForm },
            h(Icon, { name: 'back', size: 15 }), T(t, 'tm.back')),
          h('h2', { className: 'tsSectionTitle' }, T(t, copyingFrom ? 'tm.copyTitle' : editingId ? 'tm.editTitle' : 'tm.addTitle')),
          h('p', { className: 'tsSectionSub' }, T(t, 'tm.editorSubtitle')),
        ),
      ),
      h('form', { className: 'tsFormCard', onSubmit: save, noValidate: true },
        h('div', { className: 'tsFormNotices' },
          h('div', { className: 'tsFormIntro' }, h(Icon, { name: 'lock', size: 17 }), h('span', null, T(t, 'tm.formIntro'))),
          copyingFrom
            ? h('div', { className: 'tsCopyNote', role: 'status' },
              h(Icon, { name: 'copy', size: 14 }),
              h('span', null, T(t, copyingFrom.hasApiKey && draft.authType !== 'none' ? 'tm.copyHintSecret' : 'tm.copyHint', { name: copyingFrom.name })))
            : null,
        ),
        error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
        h('div', { className: 'tsFormGrid' },
          h(Field, { label: T(t, 'tm.field.name') + ' *', htmlFor: 'ts-tm-name' },
            h('input', {
              id: 'ts-tm-name', className: 'ts-input', type: 'text', value: draft.name, maxLength: 100,
              placeholder: T(t, 'tm.field.namePlaceholder'), autoFocus: true,
              onChange: (event) => updateDraft({ name: event.target.value }),
            })),
          h(Field, { label: T(t, 'tm.field.authType'), htmlFor: 'ts-tm-auth-type' },
            h('select', {
              id: 'ts-tm-auth-type', className: 'ts-input ts-select', value: draft.authType,
              onChange: (event) => changeAuthType(event.target.value),
            }, authOptions.map((value) => h('option', { key: value, value }, T(t, `tm.field.auth.${value}`))))),
          h('div', { className: 'ts-span2' },
            h(Field, { label: T(t, 'tm.field.baseUrl') + ' *', htmlFor: 'ts-tm-base-url', help: T(t, 'tm.field.baseUrlHelp') },
              h('input', {
                id: 'ts-tm-base-url', className: 'ts-input', type: 'url', value: draft.baseUrl,
                placeholder: T(t, 'tm.field.baseUrlPlaceholder'), spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ baseUrl: event.target.value }),
              }))),
          draft.authType === 'apiKeyHeader'
            ? h(Field, { label: T(t, 'tm.field.headerName'), htmlFor: 'ts-tm-header-name', help: T(t, 'tm.field.headerNameHelp') },
              h('input', {
                id: 'ts-tm-header-name', className: 'ts-input', type: 'text', value: draft.authHeaderName,
                maxLength: 200, spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ authHeaderName: event.target.value }),
              }))
            : null,
          draft.authType === 'apiKeyQuery'
            ? h(Field, { label: T(t, 'tm.field.queryName'), htmlFor: 'ts-tm-query-name', help: T(t, 'tm.field.queryNameHelp') },
              h('input', {
                id: 'ts-tm-query-name', className: 'ts-input', type: 'text', value: draft.authQueryName,
                maxLength: 200, spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ authQueryName: event.target.value }),
              }))
            : null,
          draft.authType !== 'none'
            ? h('div', { className: 'ts-span2' },
              h(Field, {
                label: T(t, 'tm.field.apiKey') + ' *', htmlFor: 'ts-tm-api-key',
                help: T(t, 'tm.field.apiKeyHelp'),
              },
              h('div', { className: 'ts-secretWrap' },
                h('input', {
                  id: 'ts-tm-api-key', className: 'ts-input', type: showKey ? 'text' : 'password',
                  value: draft.apiKey, maxLength: 4000, spellCheck: false, autoComplete: 'new-password',
                  placeholder: hasStoredSecret && !draft.apiKey
                    ? T(t, 'tm.field.apiKeyKeep') : T(t, 'tm.field.apiKeyPlaceholder'),
                  onChange: (event) => updateDraft({ apiKey: event.target.value }),
                }),
                h('button', {
                  type: 'button', className: 'ts-iconBtn ts-secretToggle',
                  'aria-label': T(t, showKey ? 'tm.field.hideKey' : 'tm.field.showKey'),
                  onClick: () => setShowKey((value) => !value),
                }, h(Icon, { name: showKey ? 'eyeOff' : 'eye', size: 15 })),
              )),
              hasStoredSecret ? h('p', { className: 'ts-help' }, T(t, 'tm.field.secretSaved')) : null)
            : (hasStoredSecret
              ? h('label', { className: 'ts-checkboxRow ts-span2' },
                h('input', {
                  type: 'checkbox', checked: draft.clearApiKey,
                  onChange: (event) => updateDraft({ clearApiKey: event.target.checked, apiKey: '' }),
                }),
                h('span', null, T(t, 'tm.field.clearApiKey')))
              : null),
        ),
        h('div', { className: 'tsModelSubsection' },
          h('h3', { className: 'tsModelSubTitle' }, T(t, 'tm.section.request')),
          h('div', { className: 'tsFormGrid' },
            h(Field, { label: T(t, 'tm.field.method'), htmlFor: 'ts-tm-method' },
              h('select', {
                id: 'ts-tm-method', className: 'ts-input ts-select', value: draft.method,
                onChange: (event) => updateDraft({ method: event.target.value }),
              }, ['GET', 'POST'].map((value) => h('option', { key: value, value }, value)))),
            h('div', null),
            h('div', { className: 'ts-span2' },
              h(Field, { label: T(t, 'tm.field.path'), htmlFor: 'ts-tm-path', help: T(t, 'tm.field.pathHelp') },
                h('input', {
                  id: 'ts-tm-path', className: 'ts-input', type: 'text', value: draft.path,
                  maxLength: 2000, placeholder: T(t, 'tm.field.pathPlaceholder'),
                  spellCheck: false, autoComplete: 'off',
                  onChange: (event) => updateDraft({ path: event.target.value }),
                }))),
            h(Field, { label: T(t, 'tm.field.headers'), htmlFor: 'ts-tm-headers', help: T(t, 'tm.field.headersHelp') },
              h('textarea', {
                id: 'ts-tm-headers', className: 'ts-textarea tsModelLines', value: draft.headersText,
                placeholder: T(t, 'tm.field.headersPlaceholder'), spellCheck: false, rows: 3,
                onChange: (event) => updateDraft({ headersText: event.target.value }),
              })),
            h(Field, { label: T(t, 'tm.field.query'), htmlFor: 'ts-tm-query', help: T(t, 'tm.field.queryHelp') },
              h('textarea', {
                id: 'ts-tm-query', className: 'ts-textarea tsModelLines', value: draft.queryText,
                placeholder: T(t, 'tm.field.queryPlaceholder'), spellCheck: false, rows: 3,
                onChange: (event) => updateDraft({ queryText: event.target.value }),
              })),
            h(Field, { label: T(t, 'tm.field.timeoutMs'), htmlFor: 'ts-tm-timeout', help: T(t, 'tm.field.timeoutHelp') },
              h('input', {
                id: 'ts-tm-timeout', className: 'ts-input', type: 'number', min: 1000, max: 30000, step: 1000,
                value: draft.timeoutMs, onChange: (event) => updateDraft({ timeoutMs: event.target.value }),
              })),
            draft.method === 'POST'
              ? h('div', { className: 'ts-span2' },
                h(Field, { label: T(t, 'tm.field.body'), htmlFor: 'ts-tm-body', help: T(t, 'tm.field.bodyHelp') },
                  h('textarea', {
                    id: 'ts-tm-body', className: 'ts-textarea tsModelLines', value: draft.body,
                    placeholder: T(t, 'tm.field.bodyPlaceholder'), spellCheck: false, rows: 4,
                    onChange: (event) => updateDraft({ body: event.target.value }),
                  }))) : null,
          ),
        ),
        h('div', { className: 'tsModelSubsection' },
          h('h3', { className: 'tsModelSubTitle' }, T(t, 'tm.section.pagination')),
          h('div', { className: 'tsFormGrid' },
            h('div', { className: 'ts-span2 tsPaginationGuide' },
              h('p', { className: 'ts-help' }, T(t, 'tm.field.paginationIntro')),
              draft.paginationMode === 'page'
                ? h('p', { className: 'tsPaginationExample' }, T(t, 'tm.field.paginationPageExample'))
                : draft.paginationMode === 'cursor'
                  ? h('p', { className: 'tsPaginationExample' }, T(t, 'tm.field.paginationCursorExample'))
                  : null),
            h(Field, { label: T(t, 'tm.field.paginationMode'), htmlFor: 'ts-tm-pagination-mode' },
              h('select', {
                id: 'ts-tm-pagination-mode', className: 'ts-input ts-select', value: draft.paginationMode,
                onChange: (event) => updateDraft({ paginationMode: event.target.value }),
              }, paginationOptions.map((value) => h('option', { key: value, value }, T(t, `tm.field.pagination.${value}`))))),
            h('div', null),
            h(Field, { label: T(t, 'tm.field.itemsPath') + ' *', htmlFor: 'ts-tm-items-path', help: T(t, 'tm.field.itemsPathHelp') },
              h('input', {
                id: 'ts-tm-items-path', className: 'ts-input', type: 'text', value: draft.itemsPath,
                maxLength: 500, placeholder: 'data.items', spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ itemsPath: event.target.value }),
              })),
            draft.paginationMode !== 'none'
              ? h(Field, { label: T(t, 'tm.field.maxPages'), htmlFor: 'ts-tm-max-pages', help: T(t, 'tm.field.maxPagesHelp') },
                h('input', {
                  id: 'ts-tm-max-pages', className: 'ts-input', type: 'number', min: 1, max: 50,
                  value: draft.maxPages, onChange: (event) => updateDraft({ maxPages: event.target.value }),
                })) : null,
            draft.paginationMode === 'page'
              ? h(Field, { label: T(t, 'tm.field.pageParam'), htmlFor: 'ts-tm-page-param', help: T(t, 'tm.field.pageParamHelp') },
                h('input', {
                  id: 'ts-tm-page-param', className: 'ts-input', type: 'text', value: draft.pageParam,
                  maxLength: 200, placeholder: 'page', spellCheck: false, autoComplete: 'off',
                  onChange: (event) => updateDraft({ pageParam: event.target.value }),
                })) : null,
            draft.paginationMode !== 'none'
              ? h(Field, { label: T(t, 'tm.field.pageSizeParam'), htmlFor: 'ts-tm-page-size-param', help: T(t, 'tm.field.pageSizeParamHelp') },
                h('input', {
                  id: 'ts-tm-page-size-param', className: 'ts-input', type: 'text', value: draft.pageSizeParam,
                  maxLength: 200, placeholder: 'pageSize', spellCheck: false, autoComplete: 'off',
                  onChange: (event) => updateDraft({ pageSizeParam: event.target.value }),
                })) : null,
            draft.paginationMode === 'page'
              ? h(Field, { label: T(t, 'tm.field.pageStart'), htmlFor: 'ts-tm-page-start', help: T(t, 'tm.field.pageStartHelp') },
                h('input', {
                  id: 'ts-tm-page-start', className: 'ts-input', type: 'number', min: 0, value: draft.pageStart,
                  onChange: (event) => updateDraft({ pageStart: event.target.value }),
                })) : null,
            draft.paginationMode !== 'none'
              ? h(Field, { label: T(t, 'tm.field.pageSize'), htmlFor: 'ts-tm-page-size', help: T(t, 'tm.field.pageSizeHelp') },
                h('input', {
                  id: 'ts-tm-page-size', className: 'ts-input', type: 'number', min: 1, max: 1000, value: draft.pageSize,
                  onChange: (event) => updateDraft({ pageSize: event.target.value }),
                })) : null,
            draft.paginationMode === 'page'
              ? h('div', { className: 'ts-span2' },
                h(Field, { label: T(t, 'tm.field.totalPath'), htmlFor: 'ts-tm-total-path', help: T(t, 'tm.field.totalPathHelp') },
                  h('input', {
                    id: 'ts-tm-total-path', className: 'ts-input', type: 'text', value: draft.totalPath,
                    maxLength: 500, placeholder: 'data.total', spellCheck: false, autoComplete: 'off',
                    onChange: (event) => updateDraft({ totalPath: event.target.value }),
                  }))) : null,
            draft.paginationMode === 'cursor'
              ? h(Field, { label: T(t, 'tm.field.cursorParam'), htmlFor: 'ts-tm-cursor-param', help: T(t, 'tm.field.cursorParamHelp') },
                h('input', {
                  id: 'ts-tm-cursor-param', className: 'ts-input', type: 'text', value: draft.cursorParam,
                  maxLength: 200, placeholder: 'cursor', spellCheck: false, autoComplete: 'off',
                  onChange: (event) => updateDraft({ cursorParam: event.target.value }),
                })) : null,
            draft.paginationMode === 'cursor'
              ? h(Field, { label: T(t, 'tm.field.cursorPath') + ' *', htmlFor: 'ts-tm-cursor-path', help: T(t, 'tm.field.cursorPathHelp') },
                h('input', {
                  id: 'ts-tm-cursor-path', className: 'ts-input', type: 'text', value: draft.cursorPath,
                  maxLength: 500, placeholder: 'data.nextCursor', spellCheck: false, autoComplete: 'off',
                  onChange: (event) => updateDraft({ cursorPath: event.target.value }),
                })) : null,
            draft.paginationMode === 'cursor'
              ? h('div', { className: 'ts-span2' },
                h(Field, { label: T(t, 'tm.field.hasMorePath'), htmlFor: 'ts-tm-has-more-path', help: T(t, 'tm.field.hasMorePathHelp') },
                  h('input', {
                    id: 'ts-tm-has-more-path', className: 'ts-input', type: 'text', value: draft.hasMorePath,
                    maxLength: 500, placeholder: 'data.hasMore', spellCheck: false, autoComplete: 'off',
                    onChange: (event) => updateDraft({ hasMorePath: event.target.value }),
                  }))) : null,
          ),
        ),
        h('div', { className: 'tsModelSubsection' },
          h('h3', { className: 'tsModelSubTitle' }, T(t, 'tm.section.transform')),
          h('div', { className: 'tsFormGrid' },
            h(Field, { label: T(t, 'tm.field.transformMode'), htmlFor: 'ts-tm-transform-mode' },
              h('select', {
                id: 'ts-tm-transform-mode', className: 'ts-input ts-select', value: draft.transformMode,
                onChange: (event) => updateDraft({ transformMode: event.target.value }),
              }, ['mapping', 'jsonata'].map((value) => h('option', { key: value, value }, T(t, `tm.field.transform.${value}`))))),
          ),
          draft.transformMode === 'mapping'
            ? h(React.Fragment, null,
              h('p', { className: 'ts-help' }, T(t, 'tm.field.mappingHelp')),
              h('div', { className: 'tsModelMapGrid' }, THING_MODEL_MAPPING_FIELDS.map((field) => h(Field, {
                key: field.key,
                label: `${T(t, field.labelKey)}${field.optional ? ` (${T(t, 'tm.field.map.optional')})` : ''}`,
                htmlFor: `ts-tm-map-${field.key}`,
              }, h('input', {
                id: `ts-tm-map-${field.key}`, className: 'ts-input', type: 'text',
                value: draft.mapping[field.key] || '', maxLength: 500,
                placeholder: field.optional ? T(t, 'tm.field.map.optionalPlaceholder') : T(t, 'tm.field.map.pathPlaceholder'),
                spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateMapping(field.key, event.target.value),
              })))))
            : h(React.Fragment, null,
              h(Field, { label: T(t, 'tm.field.script'), htmlFor: 'ts-tm-script', help: T(t, 'tm.field.scriptHelp') },
                h('textarea', {
                  id: 'ts-tm-script', className: 'ts-textarea', value: draft.script,
                  placeholder: T(t, 'tm.field.scriptPlaceholder'), spellCheck: false, rows: 12,
                  onChange: (event) => updateDraft({ script: event.target.value }),
                })),
              h('div', { className: 'tsSqlActions' },
                h('button', {
                  type: 'button', className: 'ts-btn ts-btnSmall',
                  onClick: () => updateDraft({ script: THING_MODEL_SCRIPT_EXAMPLE }),
                }, T(t, 'tm.field.scriptExample')))),
        ),
        testResult && testResult.kind === 'error'
          ? h('div', { className: 'tsTestResult tsTestResultError', role: 'alert' },
            h(Icon, { name: 'close', size: 15 }),
            h('div', null, h('strong', null, T(t, 'tm.testFailed')), h('span', { className: 'tsTestDetail' }, testResult.message)))
          : null,
        testResult && testResult.kind === 'ok'
          ? h('div', { className: 'tsModelPreviewBlock' },
            h('div', { className: 'tsTestResult tsTestResultOk', role: 'status' },
              h(Icon, { name: 'check', size: 15 }),
              h('div', null,
                h('strong', null, T(t, 'tm.testOk', {
                  ms: Math.round(testResult.data.elapsedMs), pages: testResult.data.pageCount,
                })),
                h('span', { className: 'tsTestDetail' },
                  testResult.data.modelCount === 0
                    ? T(t, 'tm.testEmpty')
                    : T(t, 'tm.testDetail', {
                      models: testResult.data.modelCount, properties: testResult.data.propertyCount,
                    })))),
            preview && preview.rows.length > 0
              ? h(React.Fragment, null,
                h('h4', { className: 'tsModelPreviewTitle' }, T(t, 'tm.previewTitle')),
                h('div', { className: 'ts-tableScroll tsModelTableScroll' },
                  h('table', { className: 'ts-table' },
                    h('thead', null, h('tr', null,
                      ['tm.previewModel', 'tm.previewCode', 'tm.previewProperty', 'tm.previewCode', 'tm.previewUnit', 'tm.previewDataType', 'tm.previewAccessMode']
                        .map((key, index) => h('th', { key: index, scope: 'col' }, T(t, key))))),
                    h('tbody', null, preview.rows.map((row, index) => h('tr', { key: index },
                      h('td', null, row.model.thingModelName),
                      h('td', { className: 'tsModelCode' }, row.model.thingModelCode),
                      h('td', null, row.property ? row.property.propertyName : '—'),
                      h('td', { className: 'tsModelCode' }, row.property ? row.property.propertyCode : '—'),
                      h('td', null, row.property && row.property.unit ? row.property.unit : '—'),
                      h('td', null, row.property && row.property.dataType ? row.property.dataType : '—'),
                      h('td', null, row.property && row.property.accessMode ? row.property.accessMode : '—')))))),
                preview.rows.length < preview.total
                  ? h('p', { className: 'ts-help' }, T(t, 'tm.previewCap', { shown: preview.rows.length })) : null)
              : null)
          : null,
        h('div', { className: 'tsFormActions' },
          h('button', { type: 'button', className: 'ts-btn', onClick: closeForm, disabled: saving }, T(t, 'cancel')),
          h('div', { className: 'tsFormActionRight' },
            h('button', {
              type: 'button', className: 'ts-btn', disabled: testing || saving, onClick: runFormTest,
            }, testing ? h(Spinner) : h(Icon, { name: 'play', size: 14 }), T(t, testing ? 'tm.testing' : 'tm.test')),
            h('button', {
              type: 'submit', className: 'ts-btn ts-btnPrimary', disabled: saving || testing,
            }, saving ? h(Spinner) : h(Icon, { name: 'check', size: 14 }), T(t, saving ? 'saving' : 'tm.save')))),
      ),
    )
  }

  return h('section', { className: 'tsSection' },
    h('div', { className: 'tsSectionHead' },
      h('div', null,
        h('h2', { className: 'tsSectionTitle' }, T(t, 'tm.title')),
        h('p', { className: 'tsSectionSub' }, T(t, 'tm.subtitle')),
      ),
      h('div', { className: 'tsHeadActions' },
        h('button', { type: 'button', className: 'ts-btn', onClick: refreshList, disabled: refreshing },
          refreshing ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), T(t, refreshing ? 'refreshing' : 'refresh')),
        h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: openAdd },
          h(Icon, { name: 'plus', size: 14 }), T(t, 'tm.add')))),
    flash ? h(Banner, { variant: 'success', onClose: () => setFlash(''), closeLabel: T(t, 'common.close') }, flash) : null,
    error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
    h('div', { className: 'tsModelBlock' },
      h('div', { className: 'tsModelBlockHead' },
        h('div', null,
          h('h3', { className: 'tsModelBlockTitle' }, T(t, 'tm.sourcesTitle')),
          h('p', { className: 'ts-help' }, T(t, 'tm.sourcesSubtitle')),
        )),
      sources.length === 0
        ? h(EmptyState, {
          icon: 'database',
          title: T(t, 'tm.emptyTitle'),
          description: T(t, 'tm.emptyDesc'),
          action: h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: openAdd },
            h(Icon, { name: 'plus', size: 14 }), T(t, 'tm.emptyCta')),
        })
        : h('div', { className: 'tsCardGrid tsModelSourceGrid' }, sources.map((source) => h('article', {
          key: source.id, className: 'tsCard tsModelSourceCard',
        },
        h('div', { className: 'tsCardTop' },
          h('div', { className: 'tsCardTitleWrap' },
            h('div', { className: 'tsCardTitleRow' },
              h('h4', { className: 'tsCardTitle', title: source.name }, source.name),
              h('span', { className: 'tsBadge' }, T(t, `tm.field.auth.${source.authType || 'none'}`)),
            ),
            h('p', { className: 'tsCardUrl', title: `${source.baseUrl}${source.path}` }, `${source.baseUrl}${source.path || ''}`),
          ),
          h('div', { className: 'tsCardActions' },
            confirmDeleteId === source.id
              ? h(React.Fragment, null,
                h('button', { type: 'button', className: 'ts-btn ts-btnDanger', onClick: () => removeSource(source) },
                  T(t, 'tm.confirmDeleteYes')),
                h('button', { type: 'button', className: 'ts-btn', onClick: () => setConfirmDeleteId(null) },
                  T(t, 'cancel')))
              : h(React.Fragment, null,
                h('button', {
                  type: 'button', className: 'ts-iconBtn', title: T(t, 'tm.copy'), 'aria-label': T(t, 'tm.copy'),
                  onClick: () => openCopy(source),
                }, h(Icon, { name: 'copy', size: 15 })),
                h('button', {
                  type: 'button', className: 'ts-iconBtn', title: T(t, 'edit'), 'aria-label': T(t, 'edit'),
                  onClick: () => openEdit(source),
                }, h(Icon, { name: 'edit', size: 15 })),
                h('button', {
                  type: 'button', className: 'ts-iconBtn ts-iconBtnDanger', title: T(t, 'delete'), 'aria-label': T(t, 'delete'),
                  onClick: () => setConfirmDeleteId(source.id),
                }, h(Icon, { name: 'trash', size: 15 })))),
        ),
        h('dl', { className: 'tsMetaGrid' },
          h('div', null, h('dt', null, T(t, 'tm.sourceMeta.request')),
            h('dd', null, `${source.method || 'GET'} ${source.path || '/'}`)),
          h('div', null, h('dt', null, T(t, 'tm.sourceMeta.pagination')),
            h('dd', null, T(t, `tm.field.pagination.${source.pagination?.mode || 'none'}`))),
          h('div', null, h('dt', null, T(t, 'tm.sourceMeta.mapping')),
            h('dd', null, T(t, `tm.field.transform.${source.transform?.mode || 'mapping'}`))),
          h('div', null, h('dt', null, T(t, 'tm.sourceMeta.secret')),
            h('dd', { className: source.hasApiKey ? 'tsCredentialSaved' : 'tsCredentialEmpty' },
              source.hasApiKey ? T(t, 'tm.secretSaved') : T(t, 'tm.secretMissing'))),
        ),
        h('p', { className: 'ts-help' }, `${T(t, 'tm.sourceMeta.updated')} ${new Date(source.updatedAt).toLocaleString()}`),
      )))),
    h('div', { className: 'tsModelBlock tsModelDictSection' },
      h('div', { className: 'tsModelBlockHead' },
        h('div', null,
          h('h3', { className: 'tsModelBlockTitle' }, T(t, 'tm.dict.title')),
          h('p', { className: 'ts-help' }, T(t, 'tm.dict.subtitle')),
        )),
      connections.length === 0
        ? h('div', { className: 'tsStaleNote', role: 'status' },
          h(Icon, { name: 'database', size: 13 }), T(t, 'tm.dict.connectionEmpty'))
        : sources.length === 0
          ? h('p', { className: 'ts-help' }, T(t, 'tm.dict.noSources'))
          : null,
      connections.length > 0
        ? h('div', { className: 'tsModelDictGrid' }, connections.map((connection) => {
          const dictionary = dictionaries.find((item) => item.connectionId === connection.id)
          const expanded = Boolean(expandedDicts[connection.id])
          const sourceExists = dictionary && sources.some((source) => source.id === dictionary.sourceId)
          const choice = syncChoices[connection.id]
            || (dictionary && sources.some((source) => source.id === dictionary.sourceId) ? dictionary.sourceId : '')
            || (sources[0] ? sources[0].id : '')
          const preview = expanded && dictionary
            ? dictionaryPreviewRows(dictionary, 240)
            : null
          return h('article', { key: connection.id, className: 'tsCard tsModelDictCard' },
            h('div', { className: 'tsCardTop' },
              h('div', { className: 'tsCardTitleWrap' },
                h('div', { className: 'tsCardTitleRow' },
                  h('h4', { className: 'tsCardTitle', title: connection.name }, connection.name),
                  h('span', { className: 'tsBadge' }, connection.database)),
                dictionary
                  ? h('p', { className: 'tsCardDesc' },
                    T(t, 'tm.dict.sourceValue', {
                      source: dictionary.sourceName || T(t, 'unknown'),
                      status: sourceExists ? '' : ` · ${T(t, 'tm.dict.sourceMissing')}`,
                    }))
                  : h('p', { className: 'tsCardDesc' }, T(t, 'tm.dict.empty'))),
              dictionary ? h('div', { className: 'tsCardActions' },
                h('button', {
                  type: 'button', className: 'ts-btn ts-btnSmall',
                  onClick: () => setExpandedDicts((previous) => ({ ...previous, [connection.id]: !previous[connection.id] })),
                }, T(t, expanded ? 'tm.dict.hide' : 'tm.dict.view')),
                h('button', {
                  type: 'button', className: 'ts-btn ts-btnSmall ts-btnDanger',
                  onClick: () => clearDictionary(connection),
                }, T(t, 'tm.dict.clear'))) : null,
            ),
            dictionary
              ? h('dl', { className: 'tsMetaGrid' },
                h('div', null, h('dt', null, T(t, 'tm.dict.modelCount')), h('dd', null, (dictionary.models || []).length)),
                h('div', null, h('dt', null, T(t, 'tm.dict.propertyCount')), h('dd', null, (dictionary.properties || []).length)),
                h('div', null, h('dt', null, T(t, 'tm.dict.syncedAt')),
                  h('dd', null, new Date(dictionary.syncedAt).toLocaleString()))) : null,
            sources.length > 0
              ? h('div', { className: 'tsModelSyncRow' },
                h(Field, { label: T(t, 'tm.dict.syncSource'), htmlFor: `ts-tm-sync-${connection.id}` },
                  h('select', {
                    id: `ts-tm-sync-${connection.id}`, className: 'ts-input ts-select', value: choice,
                    onChange: (event) => setSyncChoices((previous) => ({ ...previous, [connection.id]: event.target.value })),
                  }, sources.map((source) => h('option', { key: source.id, value: source.id }, source.name)))),
                h('button', {
                  type: 'button', className: 'ts-btn ts-btnPrimary', disabled: syncingId === connection.id,
                  onClick: () => syncDictionary(connection),
                }, syncingId === connection.id ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }),
                T(t, syncingId === connection.id ? 'tm.dict.syncing' : 'tm.dict.sync'))) : null,
            preview && preview.rows.length > 0
              ? h('div', null,
                h('h5', { className: 'tsModelPreviewTitle' }, T(t, 'tm.dict.detailTitle')),
                h('div', { className: 'ts-tableScroll tsModelTableScroll' },
                  h('table', { className: 'ts-table' },
                    h('thead', null, h('tr', null,
                      ['tm.dict.modelName', 'tm.dict.propertyName', 'tm.dict.unit', 'tm.dict.dataType', 'tm.dict.accessMode']
                        .map((key, index) => h('th', { key: index }, T(t, key))))),
                    h('tbody', null, preview.rows.map((row, index) => h('tr', { key: index },
                      h('td', null, h('span', null, row.model.name), h('span', { className: 'tsModelCode' }, row.model.code)),
                      row.property
                        ? h('td', null, row.property.name, h('span', { className: 'tsModelCode' }, row.property.propertyCode))
                        : h('td', null, '—'),
                      h('td', null, row.property && row.property.unit ? row.property.unit : '—'),
                      h('td', null, row.property && row.property.dataType ? row.property.dataType : '—'),
                      h('td', null, row.property && row.property.accessMode ? row.property.accessMode : '—')))))),
                preview.truncated ? h('p', { className: 'ts-help' }, T(t, 'tm.dict.truncated')) : null)
              : null)
          }))
        : null),
  )
}
