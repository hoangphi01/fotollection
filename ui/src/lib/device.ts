// SPDX-License-Identifier: GPL-3.0-only
// Phones and tablets (the iOS app's shell shows this same UI): `data-device="touch"` and
// `data-width` on `<html>`, set before React draws, so `index.css` gives touch its density and
// the `touch:` and `compact:` variants apply (STYLE_RULE §4). The desktop never gets either
// attribute, so nothing scoped under them reaches it. Imported first in `main.tsx`.
import { useSyncExternalStore } from 'react'

const ua = navigator.userAgent

/** An iPhone, iPad or Android device; an iPad asking for the desktop site says "Macintosh"
 * but has touch points. Not `(pointer: coarse)`: a Windows tablet keeps the desktop's look. */
export const isTouchDevice = /iPhone|iPad|iPod|Android/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)

export type WidthClass = 'compact' | 'medium' | 'wide'

const compact = window.matchMedia('(max-width: 599.98px)')
const wide = window.matchMedia('(min-width: 1180px)')
const listeners = new Set<() => void>()

/** The window's width class: a phone (< 600), a tablet, or wide (≥ 1180). */
export function widthClass(): WidthClass {
  return compact.matches ? 'compact' : wide.matches ? 'wide' : 'medium'
}

function apply() {
  document.documentElement.dataset.width = widthClass()
  listeners.forEach((listener) => listener())
}

if (isTouchDevice) {
  document.documentElement.dataset.device = 'touch'
  // A phone or tablet app: a pinch zooms the photo, never the page (MOBILE_STYLE_RULE §4.4);
  // text grows with the system's text size instead. Set here, so the desktop's page keeps zoom.
  const viewport = document.querySelector('meta[name="viewport"]')
  viewport?.setAttribute('content', `${viewport.getAttribute('content') ?? ''}, user-scalable=no`)
  compact.addEventListener('change', apply)
  wide.addEventListener('change', apply)
  apply()
}

/** The width class, following every change; always `wide` on the desktop. */
export function useWidthClass(): WidthClass {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => (isTouchDevice ? widthClass() : 'wide'),
  )
}
