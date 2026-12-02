// SPDX-License-Identifier: GPL-3.0-only
import { Columns2, SlidersHorizontal, Zap } from 'lucide-react'
import type { AppMode } from '@/ipc/bindings'

/** The three modes (FR-048) with their icons and shortcut keys: the desktop's mode switch and
 * the phone's dock 1 and chip. */
export const MODES: { mode: AppMode; icon: typeof Zap; key: string }[] = [
  { mode: 'simple', icon: Zap, key: '1' },
  { mode: 'collage', icon: Columns2, key: '2' },
  { mode: 'professional', icon: SlidersHorizontal, key: '3' },
]
