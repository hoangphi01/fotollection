// SPDX-License-Identifier: GPL-3.0-only
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBestShots } from '@/features/best-shot/use-best-shots'
import { ALL_PHOTOS } from '@/features/culling/filter'
import { useCollage } from '@/features/collage/use-collage'
import { useExport } from '@/features/export/use-export'
import { useFonts } from '@/features/fonts/use-fonts'
import { useFrameConfig } from '@/features/frame/use-frame-config'
import { useHistory } from '@/features/history/use-history'
import { useLibrary } from '@/features/library/use-library'
import { useSelectMode } from '@/features/library/use-select-mode'
import { useAppMode } from '@/features/modes/use-app-mode'
import { useProject } from '@/features/project/use-project'
import { useGallerySections } from '@/features/rollsense/use-gallery-sections'
import { useRollSense } from '@/features/rollsense/use-rollsense'
import { sameScope, useSortingQueue } from '@/features/rollsense/use-sorting-queue'
import { useRenderSettings } from '@/features/settings/use-render-settings'
import { commands, type CullFilter, type SortPick } from '@/ipc/bindings'

/**
 * The workspace both interfaces stand on (D-040 in the iOS repo): the mode, the filters and
 * RollSense's picks, the library they show, the render, frame and history state, export, the
 * project, best shots, the selection and the photo open. The desktop's `App` and the phone's
 * `TouchApp` each call it once at their root and draw it their own way; what only one of them
 * has (keyboard shortcuts, the capture screen, Quick-preview) stays in that interface.
 * `isQuickPreviewOpen` tells select mode's Esc to close Quick-preview first (desktop only).
 */
export function useWorkspace(isQuickPreviewOpen: () => boolean = () => false) {
  const { t } = useTranslation()
  // Simple mode shows one photo at a time and few settings (FR-048).
  const { mode, setMode } = useAppMode()
  const simple = mode === 'simple'
  const collageMode = mode === 'collage'
  const [filter, setFilterState] = useState<CullFilter>(ALL_PHOTOS)
  const [view, setView] = useState<'photos' | 'groups' | 'rollsense'>('photos')
  // RollSense (FR-141, ADR-0057, owner 2026-11-18): its pick narrows Pro's grid in Photos too,
  // so what was picked is edited, exported and printed; the toolbar's chip always names it and
  // clears it. Session state only, never saved in the project.
  const [picks, setPicks] = useState<SortPick[]>([])
  const rollsense = mode === 'professional' && view === 'rollsense'
  // Pro's own filter, the pick within it: what the grid, the preview, colour and export take.
  const proFilter: CullFilter = { ...filter, sort: picks }
  // Simple and Collage follow the sidebar only (folders, basket, set aside); Pro's star and
  // flag filters and RollSense's pick stay in Pro, where they can be seen and cleared.
  const viewFilter: CullFilter = mode === 'professional' ? proFilter : { ...filter, flag: 'all', minRating: 0 }
  const { photos, total, folders, queueCounts, customStamps, thumbVersions, lastImport, error, importFolder, refresh, removeFolder } =
    useLibrary(viewFilter)
  // The grid's headers under RollSense's time picks (FR-141 C2).
  const grid = useGallerySections(viewFilter, photos)
  const { settings, revision: renderRevision, update, reload } = useRenderSettings()
  // Render and frame changes bump the same Rust counter; the newest one wins.
  const [frameRevision, setFrameRevision] = useState(0)
  const frame = useFrameConfig(setFrameRevision)
  const history = useHistory()
  const fonts = useFonts()
  // One export job and destination for the settings panel and the preview (FR-055).
  const exporter = useExport()
  const project = useProject()
  const bestShots = useBestShots()
  // RollSense's queue, as Rust keeps it (owner, 2026-11-20): one store for the bar, its list
  // and the folder rows.
  const sortingQueue = useSortingQueue()
  const sense = useRollSense(filter.folders ?? [], rollsense, sortingQueue)
  // RollSense reading: the window stays free and the cards fill as it reads; the red stop on
  // the progress bar ends it, keeps nothing and goes back to Photos (owner, 2026-11-18).
  const sorting = sense.running
  const cancelSorting = () => {
    sense.cancel()
    setPicks([])
    setView('photos')
  }
  // The scope being read stops and the next waiting one starts; when it was the one shown,
  // RollSense keeps nothing of it and goes back to Photos, as before.
  const stopSorting = () => {
    const shown = sortingQueue?.running && sameScope(sortingQueue.running.folders, filter.folders ?? [])
    void commands.stopSorting()
    if (shown) {
      setPicks([])
      setView('photos')
    }
  }
  // A scope's words: its folders' names, or the Workspace.
  const scopeName = (ids: number[]) =>
    ids.length === 0 ? t('library.allPhotos') : ids.map((id) => folders.find((f) => f.id === id)?.name ?? '').filter(Boolean).join(', ')
  const waitingCount = sortingQueue?.waiting.length ?? 0
  // The folder being read; the folders waiting are the list's button beside it.
  const sortingDetail = sortingQueue?.running ? scopeName(sortingQueue.running.folders) : undefined
  const revision = Math.max(renderRevision, frameRevision, history.revision)
  // Two photos on one print (FR-035): the sheets of the photos shown.
  const collage = useCollage(viewFilter, revision, collageMode)
  const [selected, setSelected] = useState(0)
  const [viewing, setViewing] = useState(false)
  // A rating or flag change can drop the current photo out of the filter; stay in range.
  const current = Math.max(0, Math.min(selected, photos.length - 1))
  // Select mode (FR-050), like the Select button on an iPhone: photos are ticked by id.
  // Esc closes Quick-preview first, and only then leaves select mode.
  const select = useSelectMode(photos, isQuickPreviewOpen)
  // What RollSense's actions take: the photos ticked in select mode, else those the pick shows.
  const senseTargets = select.checked.size > 0 ? photos.filter((p) => select.checked.has(p.id)).map((p) => p.id) : photos.map((p) => p.id)
  const selectMode = select.active
  // Copy, paste and reset of develop settings (FR-097): one set of keys and menu items, the
  // ticked photos for a paste to many.
  const ticked = useMemo(() => [...select.checked], [select.checked])
  // Ticks follow the user across folder tabs (FR-056), so photos from several folders can be
  // gathered in one go; any other change of view starts again with none.
  const setFilter = (next: CullFilter, keepTicks = false) => {
    setFilterState(next)
    setSelected(0)
    // Another tab while RollSense is shown: back to Photos, its picks dropped; a press reads the
    // new tab (owner, 2026-11-18: the button stayed pressed while nothing read the new folder).
    // A folder ticked or unticked beside one kept stays in RollSense, over all the ticked ones.
    // Another part of the library (basket, set aside, to delete) leaves RollSense too.
    const was = filter.folders ?? []
    const now = next.folders ?? []
    const elsewhere = (next.queue ?? 'gallery') !== (filter.queue ?? 'gallery')
    if (view === 'rollsense' && (elsewhere || (JSON.stringify(now) !== JSON.stringify(was) && !now.some((f) => was.includes(f))))) {
      setView('photos')
      setPicks([])
    }
    if (!keepTicks) select.reset()
  }
  // Another mode starts clean: no select mode, no preview, no Quick-preview left over from
  // Pro (FR-048).
  const [shownMode, setShownMode] = useState(mode)
  if (shownMode !== mode) {
    setShownMode(mode)
    setViewing(false)
    select.leave()
  }

  // Best-shot groups of the folders shown (FR-056): a group belongs to its first photo's folder.
  const scopedShots = filter.folders?.length
    ? {
        ...bestShots,
        groups: bestShots.groups.filter((g) => {
          const folder = bestShots.photosById.get(g.id)?.folderId
          return folder !== undefined && (filter.folders ?? []).includes(folder)
        }),
      }
    : bestShots

  const open = (index: number) => {
    setSelected(index)
    setViewing(true)
  }
  return {
    mode, setMode, simple, collageMode, filter, setFilter, view, setView, picks, setPicks, rollsense, proFilter, viewFilter, photos, total, folders, queueCounts, customStamps, thumbVersions, lastImport, error, importFolder, refresh, removeFolder, grid, settings, renderRevision, update, reload, frameRevision, setFrameRevision, frame, history, fonts, exporter, project, bestShots, sortingQueue, sense, sorting, cancelSorting, stopSorting, scopeName, waitingCount, sortingDetail, revision, collage, selected, setSelected, viewing, setViewing, current, select, senseTargets, selectMode, ticked, scopedShots, open,
  }
}

export type Workspace = ReturnType<typeof useWorkspace>
