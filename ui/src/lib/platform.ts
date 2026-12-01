// SPDX-License-Identifier: GPL-3.0-only
import { isTouchDevice } from './device'

/** macOS gets the native menu and ⌘; Windows gets Ctrl and the UI's own shortcuts. An iPhone's
 * agent says "like Mac OS X", so touch devices are left out. */
export const isMac = navigator.userAgent.includes('Mac') && !isTouchDevice

/** The modifier key as the keyboard hints write it. */
export const MOD = isMac ? '⌘' : 'Ctrl'

/** Shift as the keyboard hints write it. */
export const SHIFT = isMac ? '⇧' : 'Shift'

/** Alt / Option as the keyboard hints write it. */
export const ALT = isMac ? '⌥' : 'Alt'
