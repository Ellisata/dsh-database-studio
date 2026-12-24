import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { React, h, useState, useEffect, useRef } from './runtime.js'
import { T, cx, errorMessage, nextCopyName } from './utils.js'
import { callApi } from './api.js'
import { confirmDialog } from './host-adapter.js'
import { useLeaveGuard } from './use-leave-guard.js'
import {
  connectionDraftFrom,
  connectionKindDraft,
  connectionPayload,
  connectionValidationError,
  isInsecureSqlAddress,
  newConnectionDraft,
} from './connection-logic.js'
import { Icon, Spinner, Banner, EmptyState, Field, Segmented } from './ui.js'

export function ConnectionsView({ data, onRefresh, t, setLeaveGuard }) {
  const connections = data.connections
  const [mode, setMode] = useState('list')
  const [editingId, setEditingId] = useState(null)
  const [copyingFrom, setCopyingFrom] = useState(null)
  const editingConnection = editingId ? connections.find((connection) => connection.id === editingId) : undefined
  const [draft, setDraft] = useState(() => newConnectionDraft())
  const baselineRef = useRef(JSON.stringify(newConnectionDraft()))
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [tests, setTests] = useState({})
  const [refreshing, setRefreshing] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const dirty = mode === 'form' && JSON.stringify(draft) !== baselineRef.current

  useLeaveGuard(setLeaveGuard, dirty, T(t, 'conn.unsavedConfirm'))
  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash])

  const openAdd = () => {
    const next = newConnectionDraft()
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditingId(null)
    setCopyingFrom(null)
    setMode('form')
    setTestResult(null)
    setError('')
    setFlash('')
    setConfirmDeleteId(null)
    setShowPassword(false)
  }
  const openEdit = (connection) => {
    const next = connectionDraftFrom(connection)
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditingId(connection.id)
    setCopyingFrom(null)
    setMode('form')
    setTestResult(null)
    setError('')
    setFlash('')
    setConfirmDeleteId(null)
    setShowPassword(false)
  }
  const openCopy = (connection) => {
    const next = {
      ...connectionDraftFrom(connection),
      name: nextCopyName(connection.name, connections.map((item) => item.name), t),
    }
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditingId(null)
    setCopyingFrom({ id: connection.id, name: connection.name, hasSecret: Boolean(connection.hasSecret) })
    setMode('form')
    setTestResult(null)
    setError('')
    setFlash('')
    setConfirmDeleteId(null)
    setShowPassword(false)
  }
  const updateDraft = (patch) => {
    setDraft((previous) => ({ ...previous, ...patch }))
    setTestResult(null)
    setError('')
  }
  const changeKind = (kind) => {
    if (editingId) return
    if (copyingFrom) setCopyingFrom(null)
    setDraft((previous) => connectionKindDraft(previous, kind))
    setTestResult(null)
    setError('')
  }
  const closeForm = () => {
    if (dirty && !confirmDialog(T(t, 'conn.unsavedConfirm'))) return
    setMode('list')
    setEditingId(null)
    setCopyingFrom(null)
    setError('')
    setTestResult(null)
  }
  const runFormTest = async () => {
    setTesting(true)
    setTestResult(null)
    setError('')
    try {
      const result = await callApi(RPC_ACTIONS.CONNECTIONS_TEST, connectionPayload(draft, editingId, copyingFrom))
      setTestResult({
        kind: 'ok',
        message: T(t, 'conn.testOk', { ms: result.latencyMs }),
        detail: draft.kind === 'tdengine'
          ? (draft.superTable.trim()
            ? T(t, 'conn.testDetailTd', { table: draft.superTable.trim(), fields: result.fieldCount })
            : T(t, 'conn.testDetailTdDb', { database: draft.database.trim() }))
          : T(t, 'conn.testDetailInflux', { database: draft.database.trim() }),
      })
    } catch (err) {
      setTestResult({ kind: 'error', message: errorMessage(err) })
    } finally {
      setTesting(false)
    }
  }
  const save = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    const validation = connectionValidationError(draft, t)
    if (validation) {
      setError(validation)
      return
    }
    if (isInsecureSqlAddress(draft.url) && !confirmDialog(T(t, 'conn.insecureConfirm'))) return
    setSaving(true)
    setError('')
    try {
      const saved = await callApi(RPC_ACTIONS.CONNECTIONS_SAVE, connectionPayload(draft, editingId, copyingFrom))
      setMode('list')
      setEditingId(null)
      setCopyingFrom(null)
      setTestResult(null)
      setFlash(T(t, 'conn.savedMessage', { name: saved.name }))
      await onRefresh().catch(() => {})
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  const removeConnection = async (id) => {
    setError('')
    try {
      await callApi(RPC_ACTIONS.CONNECTIONS_DELETE, { id })
      setConfirmDeleteId(null)
      setFlash(T(t, 'conn.deletedMessage'))
      await onRefresh().catch(() => {})
    } catch (err) {
      setConfirmDeleteId(null)
      setError(errorMessage(err))
    }
  }
  const testExisting = async (id) => {
    setTests((previous) => ({ ...previous, [id]: { state: 'pending' } }))
    try {
      const result = await callApi(RPC_ACTIONS.CONNECTIONS_TEST, { id })
      const connection = connections.find((item) => item.id === id)
      setTests((previous) => ({
        ...previous,
        [id]: {
          state: 'ok',
          message: T(t, 'conn.testOk', { ms: result.latencyMs }),
          detail: connection && connection.kind === 'tdengine'
            ? (connection.superTable
              ? T(t, 'conn.testDetailTd', { table: connection.superTable, fields: result.fieldCount })
              : T(t, 'conn.testDetailTdDb', { database: connection.database }))
            : T(t, 'conn.testDetailInflux', { database: connection ? connection.database : '' }),
        },
      }))
    } catch (err) {
      setTests((previous) => ({ ...previous, [id]: { state: 'error', message: errorMessage(err) } }))
    }
  }
  const refreshList = async () => {
    setRefreshing(true)
    setError('')
    try { await onRefresh() } catch (err) { setError(errorMessage(err)) } finally { setRefreshing(false) }
  }

  if (mode === 'form') {
    const isTd = draft.kind === 'tdengine'
    const hasStoredSecret = Boolean(editingConnection && editingConnection.hasSecret)
    const secretField = isTd ? 'password' : 'token'
    const insecureAddress = isInsecureSqlAddress(draft.url)
    return h('section', { className: 'tsSection' },
      h('div', { className: 'tsSectionHead' },
        h('div', null,
          h('button', { type: 'button', className: 'ts-backBtn', onClick: closeForm }, h(Icon, { name: 'back', size: 15 }), T(t, 'conn.back')),
          h('h2', { className: 'tsSectionTitle' }, T(t, copyingFrom ? 'conn.copyTitle' : editingId ? 'conn.editTitle' : 'conn.addTitle')),
        ),
      ),
      h('form', { className: 'tsFormCard', onSubmit: save, noValidate: true },
        h('div', { className: 'tsFormNotices' },
          h('div', { className: 'tsFormIntro' }, h(Icon, { name: 'database', size: 17 }), h('span', null, T(t, 'conn.kindHelp'))),
          copyingFrom
            ? h('div', { className: 'tsCopyNote', role: 'status' },
              h(Icon, { name: 'copy', size: 14 }),
              h('span', null, T(t, copyingFrom.hasSecret ? 'conn.copyHint' : 'conn.copyHintPlain', { name: copyingFrom.name })))
            : null,
        ),
        error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
        h('div', { className: 'tsFormGrid' },
          h(Field, { label: T(t, 'conn.field.name') + ' *', htmlFor: 'ts-conn-name' },
            h('input', {
              id: 'ts-conn-name', className: 'ts-input', type: 'text', value: draft.name, maxLength: 100,
              placeholder: T(t, 'conn.field.namePlaceholder'), autoFocus: true,
              onChange: (event) => updateDraft({ name: event.target.value }),
            })),
          h('div', { className: 'ts-field' },
            h('div', { className: 'ts-label' }, T(t, 'conn.field.kind')),
            h(Segmented, {
              label: T(t, 'conn.field.kind'),
              value: draft.kind,
              options: [
                { value: 'tdengine', label: T(t, 'conn.kind.tdengine') },
                { value: 'influxdb3', label: T(t, 'conn.kind.influxdb3') },
              ],
              disabled: Boolean(editingId),
              onChange: changeKind,
            }),
            editingId ? h('p', { className: 'ts-help' }, T(t, 'conn.field.kindFixed')) : null),
          h('div', { className: 'ts-span2' },
            h(Field, { label: T(t, 'conn.field.url') + ' *', htmlFor: 'ts-conn-url', help: T(t, 'conn.field.urlHelp') },
              h('input', {
                id: 'ts-conn-url', className: 'ts-input', type: 'url', value: draft.url,
                placeholder: T(t, isTd ? 'conn.field.urlPlaceholderTd' : 'conn.field.urlPlaceholderInflux'),
                spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ url: event.target.value }),
              })),
            insecureAddress
              ? h('div', { className: 'tsStaleNote', role: 'status', style: { marginTop: '6px' } },
                h(Icon, { name: 'database', size: 13 }), T(t, 'conn.insecureWarning'))
              : null),
          h(Field, { label: T(t, 'conn.field.database') + ' *', htmlFor: 'ts-conn-database' },
            h('input', {
              id: 'ts-conn-database', className: 'ts-input', type: 'text', value: draft.database, maxLength: 200,
              placeholder: T(t, isTd ? 'conn.field.databasePlaceholderTd' : 'conn.field.databasePlaceholderInflux'),
              spellCheck: false, autoComplete: 'off',
              onChange: (event) => updateDraft({ database: event.target.value }),
            })),
          isTd
            ? h(Field, { label: T(t, 'conn.field.superTable'), htmlFor: 'ts-conn-stable', help: T(t, 'conn.field.superTableHelp') },
              h('input', {
                id: 'ts-conn-stable', className: 'ts-input', type: 'text', value: draft.superTable, maxLength: 256,
                placeholder: T(t, 'conn.field.superTablePlaceholder'), spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ superTable: event.target.value }),
              }))
            : h('div', { className: 'ts-field ts-fieldSpacer', 'aria-hidden': true }),
          isTd
            ? h(Field, { label: T(t, 'conn.field.username') + ' *', htmlFor: 'ts-conn-username', help: T(t, 'conn.field.usernameHelp') },
              h('input', {
                id: 'ts-conn-username', className: 'ts-input', type: 'text', value: draft.username, maxLength: 200,
                placeholder: T(t, 'conn.field.usernamePlaceholder'), spellCheck: false, autoComplete: 'off',
                onChange: (event) => updateDraft({ username: event.target.value }),
              }))
            : null,
          isTd
            ? h(Field, {
              label: T(t, 'conn.field.password'), htmlFor: 'ts-conn-password',
              help: T(t, 'conn.field.secretHelp'),
            },
            h('div', { className: 'ts-secretWrap' },
              h('input', {
                id: 'ts-conn-password', className: 'ts-input', type: showPassword ? 'text' : 'password',
                value: draft.password, maxLength: 4000, spellCheck: false, autoComplete: 'new-password',
                disabled: draft.clearSecret,
                placeholder: hasStoredSecret && !draft.password ? T(t, 'conn.field.secretKeep') : T(t, 'conn.field.passwordPlaceholder'),
                onChange: (event) => updateDraft({ password: event.target.value }),
              }),
              h('button', {
                type: 'button', className: 'ts-iconBtn ts-secretToggle', disabled: draft.clearSecret,
                'aria-label': showPassword ? T(t, 'conn.field.hidePassword') : T(t, 'conn.field.showPassword'),
                onClick: () => setShowPassword((value) => !value),
              }, h(Icon, { name: showPassword ? 'eyeOff' : 'eye', size: 15 })),
            ))
            : h(Field, { label: T(t, 'conn.field.token'), htmlFor: 'ts-conn-token', help: T(t, 'conn.field.secretHelp') },
              h('div', { className: 'ts-secretWrap' },
                h('input', {
                  id: 'ts-conn-token', className: 'ts-input', type: showPassword ? 'text' : 'password', value: draft.token,
                  maxLength: 4000, spellCheck: false, autoComplete: 'new-password', disabled: draft.clearSecret,
                  placeholder: hasStoredSecret && !draft.token ? T(t, 'conn.field.secretKeep') : T(t, 'conn.field.tokenPlaceholder'),
                  onChange: (event) => updateDraft({ token: event.target.value }),
                }),
                h('button', {
                  type: 'button', className: 'ts-iconBtn ts-secretToggle', disabled: draft.clearSecret,
                  'aria-label': showPassword ? T(t, 'conn.field.hidePassword') : T(t, 'conn.field.showPassword'),
                  onClick: () => setShowPassword((value) => !value),
                }, h(Icon, { name: showPassword ? 'eyeOff' : 'eye', size: 15 })),
              )),
          hasStoredSecret
            ? h('label', { className: 'ts-checkboxRow ts-span2' },
              h('input', {
                type: 'checkbox', checked: draft.clearSecret,
                onChange: (event) => updateDraft({ clearSecret: event.target.checked, [secretField]: '' }),
              }),
              h('span', null, T(t, 'conn.field.clearSecret')))
            : null,
        ),
        testResult ? h('div', {
          className: cx('tsTestResult', testResult.kind === 'ok' ? 'tsTestResultOk' : 'tsTestResultError'),
          role: testResult.kind === 'ok' ? 'status' : 'alert',
        },
        testResult.kind === 'ok' ? h(Icon, { name: 'check', size: 15 }) : h(Icon, { name: 'close', size: 15 }),
        h('div', null,
          h('strong', null, testResult.message),
          testResult.detail ? h('span', { className: 'tsTestDetail' }, testResult.detail) : null)) : null,
        h('div', { className: 'tsFormActions' },
          h('button', { type: 'button', className: 'ts-btn', onClick: closeForm, disabled: saving }, T(t, 'cancel')),
          h('div', { className: 'tsFormActionRight' },
            h('button', {
              type: 'button', className: 'ts-btn', disabled: testing || saving, onClick: runFormTest,
            }, testing ? h(Spinner) : h(Icon, { name: 'play', size: 14 }), T(t, testing ? 'conn.testing' : 'conn.test')),
            h('button', {
              type: 'submit', className: 'ts-btn ts-btnPrimary', disabled: saving || testing,
            }, saving ? h(Spinner) : h(Icon, { name: 'check', size: 14 }), T(t, saving ? 'saving' : 'conn.save')),
          ),
        ),
      ),
    )
  }

  return h('section', { className: 'tsSection' },
    h('div', { className: 'tsSectionHead' },
      h('div', null,
        h('h2', { className: 'tsSectionTitle' }, T(t, 'conn.title')),
        h('p', { className: 'tsSectionSub' }, T(t, 'conn.subtitle')),
      ),
      h('div', { className: 'tsHeadActions' },
        h('button', { type: 'button', className: 'ts-btn', onClick: refreshList, disabled: refreshing },
          refreshing ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), T(t, refreshing ? 'refreshing' : 'refresh')),
        h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: openAdd },
          h(Icon, { name: 'plus', size: 14 }), T(t, 'conn.add')),
      ),
    ),
    flash ? h(Banner, { variant: 'success', onClose: () => setFlash(''), closeLabel: T(t, 'common.close') }, flash) : null,
    error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
    connections.length === 0
      ? h(EmptyState, {
        icon: 'database',
        title: T(t, 'conn.emptyTitle'),
        description: T(t, 'conn.emptyDesc'),
        action: h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: openAdd },
          h(Icon, { name: 'plus', size: 14 }), T(t, 'conn.emptyCta')),
      })
      : h('div', { className: 'tsCardGrid tsConnectionGrid' }, connections.map((connection) => {
        const isTd = connection.kind === 'tdengine'
        const state = tests[connection.id]
        return h('article', { key: connection.id, className: 'tsCard tsConnectionCard' },
          h('div', { className: 'tsCardTop' },
            h('div', { className: 'tsCardTitleWrap' },
              h('div', { className: 'tsCardTitleRow' },
                h('h3', { className: 'tsCardTitle', title: connection.name }, connection.name),
                h('span', { className: cx('tsBadge', isTd ? 'tsBadgeTd' : 'tsBadgeInflux') }, T(t, isTd ? 'conn.kind.tdengine' : 'conn.kind.influxdb3')),
              ),
              h('p', { className: 'tsCardUrl', title: connection.url }, connection.url),
            ),
            h('div', { className: 'tsCardActions' },
              confirmDeleteId === connection.id
                ? h(React.Fragment, null,
                  h('button', { type: 'button', className: 'ts-btn ts-btnDanger', onClick: () => removeConnection(connection.id) }, T(t, 'conn.confirmDelete')),
                  h('button', { type: 'button', className: 'ts-btn', onClick: () => setConfirmDeleteId(null) }, T(t, 'cancel')))
                : h(React.Fragment, null,
                  h('button', { type: 'button', className: 'ts-btn', onClick: () => testExisting(connection.id), disabled: state && state.state === 'pending' },
                    state && state.state === 'pending' ? h(Spinner) : h(Icon, { name: 'play', size: 13 }), T(t, 'conn.test')),
                  h('button', { type: 'button', className: 'ts-iconBtn', onClick: () => openCopy(connection), 'aria-label': T(t, 'conn.copy'), title: T(t, 'conn.copy') },
                    h(Icon, { name: 'copy', size: 15 })),
                  h('button', { type: 'button', className: 'ts-iconBtn', onClick: () => openEdit(connection), 'aria-label': T(t, 'edit'), title: T(t, 'edit') },
                    h(Icon, { name: 'edit', size: 15 })),
                  h('button', { type: 'button', className: 'ts-iconBtn ts-iconBtnDanger', onClick: () => setConfirmDeleteId(connection.id), 'aria-label': T(t, 'delete'), title: T(t, 'delete') },
                    h(Icon, { name: 'trash', size: 15 })),
                ),
            ),
          ),
          h('dl', { className: 'tsMetaGrid' },
            h('div', null, h('dt', null, T(t, 'conn.meta.database')), h('dd', null, connection.database)),
            isTd && connection.superTable ? h('div', null, h('dt', null, T(t, 'conn.meta.superTable')), h('dd', null, connection.superTable)) : null,
            isTd ? h('div', null, h('dt', null, T(t, 'conn.meta.username')), h('dd', null, connection.username)) : null,
            h('div', null, h('dt', null, isTd ? T(t, 'conn.field.password') : T(t, 'conn.field.token')),
              h('dd', { className: connection.hasSecret ? 'tsCredentialSaved' : 'tsCredentialEmpty' },
                connection.hasSecret ? T(t, 'conn.meta.secretSaved') : T(t, 'conn.meta.noSecret'))),
          ),
          state
            ? h('div', {
              className: cx('tsTestResult', state.state === 'pending' ? '' : state.state === 'ok' ? 'tsTestResultOk' : 'tsTestResultError'),
              role: state.state === 'error' ? 'alert' : 'status',
            },
            state.state === 'pending' ? h(Spinner) : h(Icon, { name: state.state === 'ok' ? 'check' : 'close', size: 15 }),
            state.state === 'pending' ? h('div', null, T(t, 'conn.testing')) : h('div', null,
              h('strong', null, state.state === 'ok' ? state.message : T(t, 'conn.testFailed')),
              state.state === 'ok' && state.detail ? h('span', { className: 'tsTestDetail' }, state.detail) : null,
              state.state === 'error' ? h('span', { className: 'tsTestDetail' }, state.message) : null))
            : null,
        )
      })),
  )
}
