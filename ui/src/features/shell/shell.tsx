// SPDX-License-Identifier: GPL-3.0-only
import { App } from '@/app'
import { TouchApp } from '@/features/touch/touch-app'
import { isTouchDevice, useWidthClass } from '@/lib/device'

/** The phone's own interface in a compact window on a touch device, the desktop's elsewhere
 * (an iPad's medium and wide windows, D-042 in the iOS repo); it follows a resize. */
export function Shell() {
  const width = useWidthClass()
  return isTouchDevice && width === 'compact' ? <TouchApp /> : <App />
}
