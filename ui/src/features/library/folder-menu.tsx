// SPDX-License-Identifier: GPL-3.0-only
import { Download, FolderSearch, RefreshCw, ScanSearch } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { RemoveButton } from '@/components/forms/danger-button'
import { ListRow } from '@/components/forms/list-row'
import { MenuKeys, MenuSeparator } from '@/components/forms/menu-content'
import { PointMenu, type Point } from '@/components/forms/row-menu'
import { commands, type FolderSummary } from '@/ipc/bindings'
import { errorText } from '@/lib/errors'
import { ALT, MOD, isMac } from '@/lib/platform'

/** A right click on a folder of the library: which one, and where. */
export type FolderMenuTarget = { folder: FolderSummary; at: Point }

export type FolderMenuActions = {
  onRefresh(): void
  /** RollSense on this folder (FR-141); absent where RollSense is not shown (Pro mode only). */
  onRollSense?: (folder: number) => void
  onExport(folder: FolderSummary): void
  onRemove(folder: number): void
  onError(message: string): void
}

/** What the sidebar's owner gives the menu: the rest the sidebar has already. */
export type FolderMenuExtras = Omit<FolderMenuActions, 'onRefresh' | 'onRemove'>

/**
 * A folder's right-click menu (FR-117, FR-148; owner, 2026-11-30, as VS Code's *Reveal in
 * Finder*): show it in Finder or Explorer, refresh, read it with RollSense, export it, and the
 * red remove last, the files kept on the disk as the row's ✕ says.
 */
export function FolderMenu({ target, onClose, ...act }: { target: FolderMenuTarget | null; onClose(): void } & FolderMenuActions) {
  const { t } = useTranslation()
  const folder = target?.folder
  const run = (action: () => unknown) => () => {
    onClose()
    void action()
  }
  const row = (icon: ReactNode, label: string, keys: readonly string[] | null, action: () => unknown) => (
    <ListRow icon={icon} trailing={keys && <MenuKeys keys={keys} />} onClick={run(action)}>
      {label}
    </ListRow>
  )
  return (
    <PointMenu at={target?.at ?? null} onClose={onClose}>
      {folder && (
        <>
          {row(<FolderSearch />, t(isMac ? 'photoMenu.finder' : 'photoMenu.explorer'), [ALT, MOD, 'R'], async () => {
            const r = await commands.revealFolder(folder.id)
            if (r.status === 'error') act.onError(errorText(r.error))
          })}
          {row(<RefreshCw />, t('library.refresh'), null, act.onRefresh)}
          <MenuSeparator />
          {act.onRollSense && row(<ScanSearch />, t('folderMenu.rollsense'), null, () => act.onRollSense?.(folder.id))}
          {row(<Download />, t('folderMenu.export'), null, () => act.onExport(folder))}
          <MenuSeparator />
          <RemoveButton wide label={t('library.removeFolder', { name: folder.name })} onClick={run(() => act.onRemove(folder.id))} />
        </>
      )}
    </PointMenu>
  )
}
