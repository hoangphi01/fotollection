// SPDX-License-Identifier: GPL-3.0-only
import { isTouchDevice } from '@/lib/device'
import { useEffect, useSyncExternalStore } from 'react'
import { events } from '@/ipc/bindings'
import { isMac } from '@/lib/platform'

/** The sections of the Settings window, in the order of its list (FR-086). */
const ALL_SECTIONS = ['general', 'export', 'memory', 'data', 'updates', 'manual', 'report', 'whatsNew'] as const
export type Section = (typeof ALL_SECTIONS)[number]
/** The sections shown. A phone or tablet has no *Updates*: its app store updates it, and Rust
 * never asks GitHub there (`UpdateSource::AppStore`). */
export const SECTIONS: readonly Section[] = isTouchDevice ? ALL_SECTIONS.filter((s) => s !== 'updates') : ALL_SECTIONS

// Which section is open, or none: one copy for the app, so the gear, the version badge and
// Cmd+, open the same window from any mode.
let open: Section | null = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the Settings window at `section`, or closes it with `null`. */
export function showSettings(section: Section | null) {
  open = section
  listeners.forEach((listener) => listener())
}

/** The section the Settings window shows, or `null` while it is closed. */
export function useSettingsWindow(): Section | null {
  return useSyncExternalStore(subscribe, () => open)
}

/**
 * Cmd+, opens the Settings window: the app menu's *Settings…* on macOS, the key itself on
 * Windows and Linux, which have no menu bar (FR-086).
 */
export function useSettingsShortcut() {
  useEffect(() => {
    const unlisten = events.menuAction.listen(({ payload }) => {
      if (payload.action === 'settings') showSettings('general')
    })
    return () => void unlisten.then((fn) => fn())
  }, [])
  useEffect(() => {
    if (isMac) return
    const onKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.altKey || e.shiftKey || e.key !== ',') return
      e.preventDefault()
      showSettings('general')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
