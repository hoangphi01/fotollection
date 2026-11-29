// SPDX-License-Identifier: GPL-3.0-only
import type { PhotoId } from '@/ipc/bindings'

/**
 * The photos a right click on `clicked` acts on (owner, 2026-11-29, as macOS and Lightroom):
 * the ticked ones when it is one of them, else that photo alone, the ticks kept.
 */
export function menuTargets(clicked: PhotoId, ticked: ReadonlySet<PhotoId>): PhotoId[] {
  return ticked.has(clicked) ? [...ticked] : [clicked]
}
