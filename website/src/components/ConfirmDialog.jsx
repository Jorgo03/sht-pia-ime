import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

// The site's own "are you sure?" dialog, in place of the browser's
// window.confirm (which ignores the site's fonts, colours, dark theme and
// language). `const confirm = useConfirm()` then
// `if (!(await confirm({ title, body, action }))) return`. A <dialog> opened
// with showModal(): focus is trapped, Escape and the Cancel button answer no.
// Bug-fix pass 2026-12-03, item 16.

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const { t } = useTranslation()
  const ref = useRef(null)
  const [ask, setAsk] = useState(null)
  const answer = useRef(null)

  const confirm = useCallback((opts) => new Promise((resolve) => {
    answer.current = resolve
    setAsk(typeof opts === 'string' ? { title: opts } : opts)
  }), [])

  useEffect(() => {
    const d = ref.current
    if (d && ask && !d.open) d.showModal()
  }, [ask])

  const finish = (yes) => {
    const resolve = answer.current
    answer.current = null
    ref.current?.close()
    setAsk(null)
    resolve?.(yes)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog ref={ref} className="dialog confirm-dialog" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); finish(false) }}>
        {ask && (
          <form className="dialog-body" method="dialog" onSubmit={(e) => { e.preventDefault(); finish(true) }}>
            <h2 id="confirm-title">{ask.title}</h2>
            {ask.body && <p className="muted">{ask.body}</p>}
            <div className="row-actions">
              <button type="button" className="btn btn-outline" onClick={() => finish(false)} autoFocus>{t('common.cancel')}</button>
              <button type="submit" className={`btn ${ask.danger ? 'btn-danger' : 'btn-primary'}`}>{ask.action ?? t('common.confirm')}</button>
            </div>
          </form>
        )}
      </dialog>
    </ConfirmContext.Provider>
  )
}

/** Resolves true when the visitor confirms, false on Cancel or Escape. */
export function useConfirm() {
  const confirm = useContext(ConfirmContext)
  // Outside the provider (a unit-rendered component): fall back to the browser.
  return confirm ?? ((opts) => Promise.resolve(window.confirm(typeof opts === 'string' ? opts : [opts.title, opts.body].filter(Boolean).join('\n\n'))))
}
