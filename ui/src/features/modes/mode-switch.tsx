// SPDX-License-Identifier: GPL-3.0-only
import { useTranslation } from 'react-i18next'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { AppMode } from '@/ipc/bindings'
import { MOD } from '@/lib/platform'
import { cn } from '@/lib/utils'
import { useAppMode } from './use-app-mode'
import { MODES } from './modes'

/** The three modes at the top of the sidebar (FR-048): Simple and Collage side by side, Pro
 * on its own row below, the whole width, to set it apart (owner, 2026-11-06) and so no label
 * runs out of its button in an 18.75 rem column. */
export function ModeSwitch() {
  const { t } = useTranslation()
  const { mode, setMode } = useAppMode()
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={mode}
      onValueChange={(v) => v && setMode(v as AppMode)}
      aria-label={t('mode.label')}
      spacing={1}
      // Two buttons a row 8 px apart, its rows 12 px apart as every row of controls (STYLE_RULE §4).
      className="grid w-full grid-cols-2 gap-x-2 gap-y-3"
    >
      {MODES.map(({ mode: m, icon: Icon, key }) => (
        <ToggleGroupItem
          key={m}
          value={m}
          className={cn('min-w-0 gap-1.5 px-2 text-xs', m === 'professional' && 'col-span-2')}
          data-hint={`${t(`mode.${m}Hint`)} · ${MOD}+${key}`}
        >
          <Icon />
          {t(`mode.${m}`)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
