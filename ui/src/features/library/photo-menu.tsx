// SPDX-License-Identifier: GPL-3.0-only
import { Archive, ClipboardPaste, Copy, Download, Expand, Flag, FolderSearch, MapPin, RotateCcwSquare, RotateCwSquare, ShoppingBasket, Star, Trash, Undo2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ResetButton } from '@/components/forms/danger-button'
import { ListRow } from '@/components/forms/list-row'
import { MenuKeys, MenuSeparator, MenuSub } from '@/components/forms/menu-content'
import { PointMenu, type Point } from '@/components/forms/row-menu'
import { commands, type CullFilter, type PhotoId, type PhotoSummary, type Queue, type QueueView } from '@/ipc/bindings'
import { openCopySettings, pasteSettings, resetSettings, useSettingsCopy } from '@/features/develop/settings-copy'
import { showExportDialog } from '@/features/export/use-export-dialog'
import { errorText } from '@/lib/errors'
import { MOD, SHIFT, isMac } from '@/lib/platform'
import { menuTargets } from './menu-targets'

/** A right click on a photo: which one, and where. */
export type PhotoMenuTarget = { photo: PhotoSummary; at: Point }

export type PhotoMenuProps = {
  target: PhotoMenuTarget | null
  onClose(): void
  /** The photos ticked in select mode (none outside it). */
  ticked: ReadonlySet<PhotoId>
  /** The photos shown, for the export's folders. */
  photos: readonly PhotoSummary[]
  /** The view the photos are in: the moves take them out of it, as the selection bar's. */
  view: QueueView
  filter: CullFilter
  /** Collage mode's settings (FR-035) for copy, paste and reset. */
  collage: boolean
  /** Opens the photo in the preview; absent in the preview itself. */
  onOpen?: () => void
  /** Sets the date and place of these photos (FR-032); absent where the dialog cannot open. */
  onDatePlace?: (ids: PhotoId[]) => void
  /** Says what failed (a file moved away from *Show in Finder*). */
  onError: (message: string) => void
}

/**
 * A photo's right-click menu (FR-117, FR-148; owner, 2026-11-29, from Lightroom's): open; rating
 * and flag; where it goes and its turn; its settings and its date; export and its file; mark
 * to delete, and the red reset last. Every row is an action found elsewhere too (a key, the selection bar, the
 * toolbar), with its keys shown; one menu for the gallery, the filmstrip and the preview.
 */
export function PhotoMenu({ target, onClose, ticked, photos, view, filter, collage, onOpen, onDatePlace, onError }: PhotoMenuProps) {
  const { t } = useTranslation()
  const { copied } = useSettingsCopy()
  const ids = target ? menuTargets(target.photo.id, ticked) : []
  const one = ids.length === 1 ? ids[0] : undefined
  const run = (action: () => unknown) => () => {
    onClose()
    void action()
  }
  const move = (queue: Queue | null) => run(() => commands.setPhotoQueue(ids, queue))
  const folders = new Set(photos.filter((p) => ids.includes(p.id)).map((p) => p.folderId)).size
  const row = (icon: ReactNode, label: string, keys: readonly string[] | null, action: () => unknown) => (
    <ListRow icon={icon} trailing={keys && <MenuKeys keys={keys} />} onClick={run(action)}>
      {label}
    </ListRow>
  )
  return (
    <PointMenu at={target?.at ?? null} onClose={onClose}>
      {onOpen && (
        <>
          {row(<Expand />, t('photoMenu.open'), ['↵'], onOpen)}
          <MenuSeparator />
        </>
      )}
      <MenuSub icon={<Star />} label={t('culling.rating')}>
        {[5, 4, 3, 2, 1].map((n) => (
          <ListRow key={n} icon={<Star />} trailing={<MenuKeys keys={[String(n)]} />} onClick={run(() => commands.setPhotoRating(ids, n))}>
            {t('culling.stars', { count: n })}
          </ListRow>
        ))}
        {row(<span className="size-4" />, t('photoMenu.noRating'), ['0'], () => commands.setPhotoRating(ids, 0))}
      </MenuSub>
      <MenuSub icon={<Flag />} label={t('photoMenu.flag')}>
        {row(<Flag />, t('photoMenu.pick'), ['P'], () => commands.setPhotoFlag(ids, 'pick'))}
        {row(<Flag />, t('photoMenu.reject'), ['X'], () => commands.setPhotoFlag(ids, 'reject'))}
        {row(<span className="size-4" />, t('photoMenu.unflag'), ['U'], () => commands.setPhotoFlag(ids, null))}
      </MenuSub>
      <MenuSeparator />
      {view !== 'print' && row(<ShoppingBasket />, t('select.toBasket'), ['↑'], move('print'))}
      {view !== 'aside' && row(<Archive />, t('select.toAside'), ['↓'], move('aside'))}
      {view !== 'gallery' && row(<Undo2 />, t('select.toGallery'), null, move(null))}
      {row(<RotateCcwSquare />, t('viewer.rotateLeftShort'), ['['], () => commands.rotatePhotos(ids, false))}
      {row(<RotateCwSquare />, t('viewer.rotateRightShort'), [']'], () => commands.rotatePhotos(ids, true))}
      <MenuSeparator />
      {one !== undefined && row(<Copy />, t('photoMenu.copy'), [SHIFT, MOD, 'C'], () => openCopySettings({ photo: one, collage }))}
      {copied && row(<ClipboardPaste />, t('develop.paste'), [SHIFT, MOD, 'V'], () => pasteSettings(ids, collage))}
      {onDatePlace && row(<MapPin />, t('places.set'), null, () => onDatePlace(ids))}
      <MenuSeparator />
      {row(<Download />, t('photoMenu.export', { count: ids.length }), [SHIFT, MOD, 'E'], () =>
        showExportDialog({ filter, count: ids.length, only: one ?? null, ticked: one === undefined ? ids : [], collage: false, folderCount: Math.max(1, folders) }),
      )}
      {one !== undefined && row(<FolderSearch />, t(isMac ? 'photoMenu.finder' : 'photoMenu.explorer'), [MOD, 'R'], async () => {
        const r = await commands.revealPhoto(one)
        if (r.status === 'error') onError(errorText(r.error))
      })}
      <MenuSeparator />
      {view !== 'delete' && row(<Trash />, t('select.toDelete'), ['⌫'], move('delete'))}
      {/* Bringing the defaults back is red, last (STYLE_RULE §4). */}
      <ResetButton wide label={t('develop.reset')} onClick={run(() => resetSettings(ids, collage))} />
    </PointMenu>
  )
}
