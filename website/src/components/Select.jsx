import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

// The site's dropdown, in place of the browser's own list (which ignores the
// site's fonts, colours and dark theme). Same props as <select>: `value`,
// `onChange(event)` with `event.target.value`, and <option> children, so a
// <select> becomes a <Select> with nothing else changed. Works with the
// keyboard like a native select (arrows, Home/End, typing a letter, Enter,
// Escape) and announces itself to screen readers as a listbox.
// <optgroup label> draws a section heading. `searchable` adds a box at the top
// of the list that filters the options as you type, ignoring accents (korce
// finds Korçë); `searchLabel` and `noMatch` are its placeholder and empty text.

function readOptions(children, group = null) {
  const out = []
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return
    if (child.type === 'option') {
      const label = Children.toArray(child.props.children).join('')
      out.push({ value: String(child.props.value ?? label), label, disabled: !!child.props.disabled, lang: child.props.lang, group })
    } else if (child.props?.children) {
      out.push(...readOptions(child.props.children, child.type === 'optgroup' ? child.props.label : group))
    }
  })
  return out
}

/** Lower case without accents, so a search needs no ë or ç. */
export const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const GAP = 6
const MAX_HEIGHT = 320

export default function Select({ value, onChange, children, className = '', id, disabled, searchable = false, searchLabel, noMatch, 'aria-label': ariaLabel, 'aria-describedby': describedBy }) {
  const options = readOptions(children)
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)
  const q = fold(query.trim())
  // The options shown, as their indexes in `options`.
  const shown = options.map((o, i) => i).filter((i) => !q || fold(options[i].label).includes(q) || fold(options[i].value).includes(q))
  const current = String(value ?? '')
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === current))
  const selected = options[selectedIndex]
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(selectedIndex)
  const [pos, setPos] = useState(null)
  const triggerRef = useRef(null)
  const listRef = useRef(null)
  const typed = useRef({ text: '', at: 0 })
  const uid = useId()
  const listId = `${uid}-list`

  // Placed against the viewport, below the trigger or above it when there
  // is more room there, so no panel or dialog edge can cut the list off.
  const place = () => {
    const r = triggerRef.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - GAP - 8
    const above = r.top - GAP - 8
    const up = below < Math.min(MAX_HEIGHT, 200) && above > below
    // Wider with a search box, so it and long names fit on one line.
    const width = Math.min(Math.max(r.width, searchable ? 280 : 200), window.innerWidth - 16)
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8)
    setPos({ left, width, maxHeight: Math.min(MAX_HEIGHT, up ? above : below), ...(up ? { bottom: window.innerHeight - r.top + GAP } : { top: r.bottom + GAP }) })
  }

  useLayoutEffect(() => {
    if (!open) return
    place()
    const onMove = () => place()
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    return () => {
      window.removeEventListener('resize', onMove)
      window.removeEventListener('scroll', onMove, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (!triggerRef.current?.contains(e.target) && !listRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  useEffect(() => {
    if (open && pos) listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, pos])

  // The search box takes the typing as soon as the list is open, with a mouse
  // and keyboard. On a touch screen that would pop the phone's keyboard up
  // over the list; there the list shows first and a tap on the box searches.
  useEffect(() => {
    if (open && pos && searchable && window.matchMedia?.('(pointer: fine)').matches) searchRef.current?.focus()
  }, [open, pos, searchable])

  const show = () => {
    setQuery('')
    setActive(selectedIndex)
    setOpen(true)
  }
  const choose = (i) => {
    const o = options[i]
    setOpen(false)
    triggerRef.current?.focus()
    if (!o || o.disabled || o.value === current) return
    onChange?.({ target: { value: o.value }, currentTarget: { value: o.value } })
  }
  // Moves through the options on screen only (a search hides the others).
  const step = (from, dir) => {
    const at = shown.indexOf(from)
    for (let j = (at < 0 ? (dir > 0 ? -1 : shown.length) : at) + dir; j >= 0 && j < shown.length; j += dir) {
      if (!options[shown[j]].disabled) return shown[j]
    }
    return at < 0 ? (shown.find((i) => !options[i].disabled) ?? from) : from
  }
  const onSearch = (text) => {
    setQuery(text)
    const f = fold(text.trim())
    const first = options.findIndex((o) => !o.disabled && (!f || fold(o.label).includes(f) || fold(o.value).includes(f)))
    if (first >= 0) setActive(first)
  }

  const onKeyDown = (e) => {
    const k = e.key
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) {
        e.preventDefault()
        show()
      }
      return
    }
    if (k === 'Escape') {
      e.preventDefault()
      e.stopPropagation() // closes only the list, not a dialog around it
      setOpen(false)
      triggerRef.current?.focus()
    } else if (k === 'Tab') setOpen(false)
    else if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => step(a, k === 'ArrowDown' ? 1 : -1))
    } else if (k === 'Home' || k === 'End' || k === 'PageUp' || k === 'PageDown') {
      e.preventDefault()
      const first = shown.find((i) => !options[i].disabled)
      const last = [...shown].reverse().find((i) => !options[i].disabled)
      setActive((a) => {
        if (k === 'Home') return first ?? a
        if (k === 'End') return last ?? a
        const at = Math.max(0, shown.indexOf(a))
        return shown[Math.max(0, Math.min(shown.length - 1, at + (k === 'PageDown' ? 8 : -8)))] ?? a
      })
    } else if (k === 'Enter' || (k === ' ' && !searchable)) {
      e.preventDefault()
      if (shown.includes(active)) choose(active)
    } else if (!searchable && k.length === 1 && /\S/.test(k)) {
      // Typing jumps to the first option that starts with what was typed.
      const now = Date.now()
      const text = (now - typed.current.at < 700 ? typed.current.text : '') + k.toLowerCase()
      typed.current = { text, at: now }
      const hit = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(text))
      if (hit >= 0) setActive(hit)
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        className={`sel-trigger ${className}`}
        disabled={disabled}
        // The select-only combobox pattern (WAI-ARIA APG): a combobox may
        // point at the highlighted option, a plain button may not. With a
        // search box, that box is the combobox and this stays a button.
        role={searchable ? undefined : 'combobox'}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && !searchable ? `${uid}-${active}` : undefined}
        aria-label={ariaLabel ? `${ariaLabel}: ${selected?.label ?? ''}` : undefined}
        aria-describedby={describedBy}
        onClick={(e) => {
          e.preventDefault()
          if (open) setOpen(false)
          else show()
        }}
        onKeyDown={onKeyDown}
      >
        <span className="sel-value" lang={selected?.lang}>{selected?.label ?? ''}</span>
        <ChevronDown className="sel-chevron" size={16} aria-hidden="true" />
      </button>
      {open && pos && createPortal(
        <div
          ref={listRef}
          className={`sel-list${searchable ? ' has-search' : ''}`}
          style={pos}
          // Keeps focus where it is while choosing (the trigger, or the search box).
          onMouseDown={(e) => e.target !== searchRef.current && e.preventDefault()}
        >
          {searchable && (
            <input
              ref={searchRef}
              type="search"
              className="sel-search"
              value={query}
              placeholder={searchLabel}
              aria-label={searchLabel}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={shown.includes(active) ? `${uid}-${active}` : undefined}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => onSearch(e.target.value)}
              onKeyDown={onKeyDown}
            />
          )}
          <ul id={listId} role="listbox" aria-label={ariaLabel} className="sel-options">
            {shown.length === 0 && <li className="sel-empty" role="presentation">{noMatch}</li>}
            {shown.map((i, n) => {
              const o = options[i]
              // A heading where a section starts; not while searching, when
              // the matches read as one list.
              const heading = !q && o.group && options[shown[n - 1]]?.group !== o.group ? o.group : null
              return [
                heading && <li key={`h-${o.group}`} className="sel-heading" role="presentation">{heading}</li>,
            <li
              key={`${o.value}-${i}`}
              id={`${uid}-${i}`}
              data-i={i}
              role="option"
              lang={o.lang}
              aria-selected={i === selectedIndex}
              aria-disabled={o.disabled || undefined}
              className={`sel-option${i === active ? ' is-active' : ''}${i === selectedIndex ? ' is-selected' : ''}`}
              onPointerMove={() => !o.disabled && active !== i && setActive(i)}
              onClick={() => !o.disabled && choose(i)}
            >
              <span>{o.label}</span>
              {i === selectedIndex && <Check size={16} aria-hidden="true" />}
            </li>,
              ]
            })}
          </ul>
        </div>,
        // A modal dialog sits above everything else, so a list opened in one stays in it.
        triggerRef.current?.closest('dialog') ?? document.body,
      )}
    </>
  )
}
