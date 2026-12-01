// SPDX-License-Identifier: GPL-3.0-only
import { GalleryHorizontalEnd, Images, ScanSearch, Sparkles, Square } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KeysInfo } from '@/components/layout/keys-info'
import { useStartupNotice } from '@/features/startup/use-startup-notices'
import { PartBoundary } from '@/components/layout/part-boundary'
import { ErrorNotice, NoticeStack } from '@/components/layout/notice-stack'
import { ToolbarButton } from '@/components/forms/toolbar-button'
import { SegmentedToggle } from '@/components/forms/segmented-toggle'
import { GroupsView } from '@/features/best-shot/groups-view'
import { useBestShots } from '@/features/best-shot/use-best-shots'
import { CullFilterBar } from '@/features/culling/cull-filter-bar'
import { ALL_PHOTOS } from '@/features/culling/filter'
import { showExportDialog } from '@/features/export/use-export-dialog'
import { commands, events, type CullFilter, type OpenPhoto, type SortPick } from '@/ipc/bindings'
import { LibraryEmptyState } from '@/features/library/library-empty-state'
import { useGallerySections } from '@/features/rollsense/use-gallery-sections'
import { LibraryGrid } from '@/features/library/library-grid'
import { TaskProgressBar } from '@/features/library/task-progress-bar'
import { useTaskProgress } from '@/features/library/use-task-progress'
import { LibrarySidebar } from '@/features/library/library-sidebar'
import { SelectionBar } from '@/features/library/selection-bar'
import { DatePlaceDialog } from '@/features/places/date-place-dialog'
import { useLibrary } from '@/features/library/use-library'
import { SettingsPanel } from '@/features/settings/settings-panel'
import { useRenderSettings } from '@/features/settings/use-render-settings'
import { useLanguage } from '@/features/settings/use-language'
import { useMotion } from '@/features/settings/use-motion'
import { usePresence } from '@/lib/motion'
import { useFrameConfig } from '@/features/frame/use-frame-config'
import { useFonts } from '@/features/fonts/use-fonts'
import { ExportDialog } from '@/features/export/export-dialog'
import { useExport } from '@/features/export/use-export'
import { useHistory } from '@/features/history/use-history'
import { PreviewDialog } from '@/features/viewer/preview-dialog'
import { QuickPreview } from '@/features/viewer/quick-preview'
import { useQuickPreview } from '@/features/viewer/use-quick-preview'
import { TitleBar } from '@/features/window/title-bar'
import { NewProjectDialog, RelinkDialog, UnsavedDialog } from '@/features/project/project-dialogs'
import { useProject } from '@/features/project/use-project'
import { useStartupScreen } from '@/features/startup/use-startup-screen'
import { useOpenWith } from '@/features/open-with/use-open-with'
import { CameraSessionBanner } from '@/features/capture/camera-session-banner'
import { CaptureDialog } from '@/features/capture/capture-dialog'
import { ConnectCameraButton } from '@/features/capture/connect-camera-button'
import { DiscardSessionDialog, type SessionChoice } from '@/features/capture/discard-session-dialog'
import { useCapture } from '@/features/capture/use-capture'
import { SelectModeButton } from '@/features/library/select-mode-button'
import { useSelectMode } from '@/features/library/use-select-mode'
import { useAppMode } from '@/features/modes/use-app-mode'
import { useModeShortcuts } from '@/features/modes/use-mode-shortcuts'
import { SettingsWindow } from '@/features/settings-window/settings-window'
import { UpdatePopup } from '@/features/about/update-popup'
import { CopySettingsDialog } from '@/features/develop/copy-settings-dialog'
import { useManualMenu } from '@/features/manual/manual-store'
import { WelcomeDialog } from '@/features/welcome/welcome-dialog'
import { pasteSettings, useSettingsCopy } from '@/features/develop/settings-copy'
import { useSettingsKeys } from '@/features/develop/use-settings-keys'
import { useRevealKey } from '@/features/library/use-reveal-key'
import { useSettingsShortcut } from '@/features/settings-window/use-settings-window'
import { CollagePanel } from '@/features/collage/collage-panel'
import { CollageView } from '@/features/collage/collage-view'
import { tickedSheets } from '@/features/collage/sheet-cells'
import { useCollage } from '@/features/collage/use-collage'
import { SimplePanel } from '@/features/simple/simple-panel'
import { SimpleView } from '@/features/simple/simple-view'
import { RemoveButton } from '@/components/forms/danger-button'
import { ToDeletePanel } from '@/features/library/to-delete-panel'
import { FitText } from '@/components/forms/fit-text'
import { PickChip } from '@/features/rollsense/pick-chip'
import { RollSensePanel } from '@/features/rollsense/rollsense-panel'
import { SenseBar } from '@/features/rollsense/sense-bar'
import { useRollSense } from '@/features/rollsense/use-rollsense'
import { SortingQueueMenu } from '@/features/rollsense/sorting-queue-menu'
import { sameScope, useSortingQueue } from '@/features/rollsense/use-sorting-queue'

/** No ticks: outside select mode a right click acts on the photo clicked (FR-148). */
const NO_TICKS: ReadonlySet<number> = new Set()

export function App() {
  const { t } = useTranslation()
  useStartupScreen()
  // The language applies in every mode, not only where its picker is (FR-020).
  useLanguage()
  useMotion()
  // Simple mode shows one photo at a time and few settings (FR-048).
  const { mode, setMode } = useAppMode()
  useModeShortcuts(setMode)
  useSettingsShortcut()
  useManualMenu()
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
  // Tethered capture (FR-062, FR-063): the capture screen and the session tabs.
  // The camera went away by itself (unplugged, turned off): show the session's tab, as
  // closing the capture screen does (ADR-0028).
  const onCameraGone = useRef<() => void>(() => {})
  const capture = useCapture({ onGone: () => onCameraGone.current() })
  const [discarding, setDiscarding] = useState<number | null>(null)
  // The Relink dialog opens by itself after Open; "Later" hides it until the next project.
  const [relinkHiddenFor, setRelinkHiddenFor] = useState<number | null>(null)
  const revision = Math.max(renderRevision, frameRevision, history.revision)
  // Two photos on one print (FR-035): the sheets of the photos shown.
  const collage = useCollage(viewFilter, revision, collageMode)
  const [selected, setSelected] = useState(0)
  const [viewing, setViewing] = useState(false)
  // A rating or flag change can drop the current photo out of the filter; stay in range.
  const current = Math.max(0, Math.min(selected, photos.length - 1))
  // Select mode (FR-050), like the Select button on an iPhone: photos are ticked by id.
  const [hovered, setHovered] = useState<number | null>(null)
  // Esc closes Quick-preview first, and only then leaves select mode.
  const select = useSelectMode(photos, () => document.querySelector('[data-quick-preview]') !== null)
  // What RollSense's actions take: the photos ticked in select mode, else those the pick shows.
  const senseTargets = select.checked.size > 0 ? photos.filter((p) => select.checked.has(p.id)).map((p) => p.id) : photos.map((p) => p.id)
  const selectMode = select.active
  // Copy, paste and reset of develop settings (FR-097): one set of keys and menu items, the
  // ticked photos for a paste to many.
  const ticked = useMemo(() => [...select.checked], [select.checked])
  useSettingsKeys(ticked, mode === 'collage')
  const { copied, target: shownPhoto } = useSettingsCopy()
  /** The ticked photos whose date and place are being set (FR-032). */
  const [datePlaceIds, setDatePlaceIds] = useState<number[] | null>(null)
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
  const quick = useQuickPreview(selectMode, photos.length, hovered, select.anchor ?? current, select.toggle)
  const quickPhoto = quick.index === null ? undefined : photos[quick.index]
  // Drawn for its fade out once released (FR-100).
  const quickShown = usePresence(quickPhoto ?? null)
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

  // "Open with" (FR-054): the photo's folder tab, then its preview once that folder's photos
  // are listed (an older list would give the wrong index).
  const [photoRequest, setPhotoRequest] = useState<OpenPhoto | null>(null)
  useOpenWith((request) => {
    // The photo opens in the preview, which is Pro's (FR-054, FR-048).
    setMode('professional')
    select.leave()
    setFilter({ ...ALL_PHOTOS, folders: [request.folder] })
    setPhotoRequest(request)
  })
  if (photoRequest && photos.length > 0 && photos.every((p) => p.folderId === photoRequest.folder)) {
    const index = photos.findIndex((p) => p.id === photoRequest.id)
    setPhotoRequest(null)
    if (index >= 0) open(index)
  }

  // Closing the capture screen lets the camera go and shows this session's tab (ADR-0028);
  // a shot clicked in its column opens in the preview, the same way as "Open with".
  const closeCapture = (shot?: OpenPhoto) => {
    const folder = shot?.folder ?? capture.sessionFolder
    void capture.disconnect()
    if (folder === null) return
    if (shot) setMode('professional')
    select.leave()
    setFilter({ ...ALL_PHOTOS, folders: [folder] })
    if (shot) setPhotoRequest(shot)
  }
  // Closing the app with session tabs not saved asks first (ADR-0028): Rust holds the close
  // and sends `quit-blocked`, and the answer ends with `quit_app`.
  const [quitting, setQuitting] = useState<number[] | null>(null)
  useEffect(() => {
    const unlisten = events.quitBlocked.listen((e) => setQuitting(e.payload.sessions))
    return () => void unlisten.then((off) => off())
  }, [])
  const chooseForQuit = async (choice: SessionChoice) => {
    const sessions = quitting
    setQuitting(null)
    if (sessions === null || choice === 'cancel') return
    await capture.disconnect()
    // Highest id first: deleting a tab renumbers the ones after it.
    for (const folder of [...sessions].sort((x, y) => y - x)) {
      const done = choice === 'save' ? await capture.saveSession(folder) : await capture.discardSession(folder)
      if (!done) return
    }
    await commands.quitApp()
  }

  useEffect(() => {
    onCameraGone.current = () => closeCapture()
  })
  const onlyFolder = filter.folders?.length === 1 ? filter.folders[0] : undefined
  const sessionTab =
    onlyFolder !== undefined && (filter.queue ?? 'gallery') === 'gallery' && capture.sessions.includes(onlyFolder)
      ? onlyFolder
      : null
  // A damaged settings file, said once (ADR-0048).
  const startupNotice = useStartupNotice()
  // The main view's error. A dismissed one stays hidden while it lasts; once it clears, the
  // same error from a new attempt (another Connect) shows again.
  // A photo menu's failure (a file moved away from *Show in Finder*, FR-148).
  const [menuError, setMenuError] = useState<string | null>(null)
  useRevealKey(
    shownPhoto?.photo ?? (mode === 'professional' ? photos[current]?.id : undefined),
    filter.folders?.length === 1 ? filter.folders[0] : undefined,
    setMenuError,
  )
  const mainError = error ?? menuError ?? bestShots.error ?? (capture.phase === 'connected' ? null : capture.error) ?? startupNotice
  const [dismissedError, setDismissedError] = useState<string | null>(null)
  if (mainError === null && dismissedError !== null) setDismissedError(null)
  const shownError = mainError !== dismissedError ? mainError : null
  const taskProgress = useTaskProgress()
  const discardSession = (folder: number) => {
    // Folder ids are renumbered when a tab goes: show every photo again.
    setFilter({ ...filter, folders: [], queue: 'gallery' })
    void capture.discardSession(folder)
  }
  const chooseForSession = (choice: SessionChoice) => {
    const folder = discarding
    setDiscarding(null)
    if (folder === null) return
    if (choice === 'save') void capture.saveSession(folder)
    else if (choice === 'discard') discardSession(folder)
  }

  return (
    <div className="flex h-screen touch:h-dvh flex-col overflow-hidden touch:pt-(--safe-top) touch:pr-(--safe-right) touch:pb-(--safe-bottom) touch:pl-(--safe-left) bg-background text-foreground select-none">
      <TitleBar name={project.document.name ?? t('project.untitled')} />
      <div className="flex min-h-0 flex-1 compact:flex-col compact:overflow-y-auto">
      {/* The folder list fails alone (ADR-0048). */}
      <div className="contents">
      <PartBoundary part="folders">
      <LibrarySidebar
        folders={folders}
        sorting={sortingQueue}
        selected={filter.folders ?? []}
        onSelect={(next) => setFilter({ ...filter, folders: next, queue: 'gallery' }, (filter.queue ?? 'gallery') === 'gallery')}
        queue={filter.queue ?? 'gallery'}
        onQueue={(queue) => setFilter({ ...filter, folders: [], queue })}
        queueCounts={queueCounts}
        lastImport={lastImport}
        onOpenFolder={() => void importFolder()}
        onRefresh={() => void refresh()}
        onRemoveFolder={(id) => {
          // A camera session's shots are only in the app's data: closing its tab asks first.
          if (capture.sessions.includes(id)) {
            setDiscarding(id)
            return
          }
          // Folder ids are renumbered after a removal: show every photo again.
          setFilter({ ...filter, folders: [], queue: 'gallery' })
          void removeFolder(id)
        }}
        project={project}
        onShowRelink={() => setRelinkHiddenFor(null)}
        cameraAction={<ConnectCameraButton capture={capture} />}
        folderMenu={{
          onRollSense:
            mode === 'professional'
              ? (id) => {
                  setFilter({ ...filter, folders: [id], queue: 'gallery' })
                  setView('rollsense')
                }
              : undefined,
          onExport: (f) => showExportDialog({ filter: { ...ALL_PHOTOS, folders: [f.id] }, count: f.count, only: null, ticked: [], collage: false, folderCount: 1 }),
          onError: setMenuError,
        }}
      />
      </PartBoundary>
      </div>
      <main className="flex min-w-0 flex-1 flex-col compact:min-h-[70dvh]">
        <NoticeStack>
          {shownError && <ErrorNotice message={shownError} onDismiss={() => {
                setDismissedError(shownError)
                setMenuError(null)
              }} />}
          {sessionTab !== null && (
            <CameraSessionBanner
              count={folders.find((f) => f.id === sessionTab)?.count ?? 0}
              onSave={() => void capture.saveSession(sessionTab)}
              onDiscard={() => setDiscarding(sessionTab)}
            />
          )}
          {taskProgress && (
            <TaskProgressBar
              progress={taskProgress}
              onCancel={(taskProgress.task === 'sort' || taskProgress.task === 'duplicates') && sorting ? stopSorting : taskProgress.task === 'trash' ? () => void commands.cancelTrash() : undefined}
              detail={taskProgress.task === 'sort' || taskProgress.task === 'duplicates' ? sortingDetail : undefined}
              menu={
                (taskProgress.task === 'sort' || taskProgress.task === 'duplicates') && sortingQueue && waitingCount > 0 ? (
                  <SortingQueueMenu
                    queue={sortingQueue}
                    name={scopeName}
                    onStop={stopSorting}
                    onRemove={(scope) => void commands.removeSorting(scope)}
                    onStopAll={cancelSorting}
                  />
                ) : undefined
              }
            />
          )}
        </NoticeStack>
        {/* The main view fails alone, its notices above it stay (ADR-0048). */}
        <div className="flex min-h-0 flex-1 flex-col">
        <PartBoundary part="main">
        {total === 0 ? (
          <LibraryEmptyState onOpenFolder={() => void importFolder()} />
        ) : collageMode ? (
          <CollageView
            collage={collage}
            photos={photos}
            settings={settings}
            onSettingsChange={(c) => void update(c)}
            exporter={exporter}
            filter={viewFilter}
            customStamps={customStamps}
            revision={revision}
            generation={project.document.generation}
            select={select}
            onSettingsReload={reload}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
          />
        ) : simple ? (
          <SimpleView
            photos={photos}
            index={current}
            onIndexChange={setSelected}
            view={filter.queue ?? 'gallery'}
            revision={revision}
            queueCounts={queueCounts}
          />
        ) : (
          <>
            {/* Sized by the space between the sidebars, not the window: labels collapse to
                icons first, then the filters wrap to a second row. */}
            {/* Always one line (STYLE_RULE §4): filters are dropdowns, hints hide when narrow. */}
            <div className="@container box-content flex h-header shrink-0 flex-nowrap items-center gap-2 overflow-hidden compact:overflow-x-auto border-b px-4 text-sm">
              {/* Best shot's cluster: its two views and its button (owner, 2026-11-18). */}
              <SegmentedToggle<'photos' | 'groups'>
                fit
                value={view === 'rollsense' ? undefined : view}
                onChange={setView}
                ariaLabel={t('bestShot.view')}
                options={[
                  { value: 'photos', label: t('bestShot.viewPhotos'), icon: <Images /> },
                  { value: 'groups', label: t('bestShot.viewGroups', { count: scopedShots.groups.length }), icon: <GalleryHorizontalEnd /> },
                ]}
              />
                {bestShots.running ? (
                  <ToolbarButton
                    icon={<Square />}
                    label={t('bestShot.stop')}
                    labelFrom="5xl"
                    onClick={bestShots.cancel}
                    data-hint={t('bestShot.findHint')}
                  />
                ) : (
                  <ToolbarButton
                    icon={<Sparkles />}
                    label={t('bestShot.find')}
                    // Its icon alone below 64 rem, so the full words of the views and RollSense
                    // fit beside the filters (UI-LAYOUT-010, Hungarian at 1400 px).
                    labelFrom="5xl"
                    onClick={() => {
                      setView('groups')
                      void bestShots.analyze()
                    }}
                    data-hint={t('bestShot.findHint')}
                  />
                )}
              {/* RollSense apart, in its own colour, pressed in while shown (owner, 2026-11-18). */}
              <ToolbarButton
                icon={<ScanSearch />}
                label={t('rollsense.view')}
                // Its icon alone below 64 rem, as Find best shots (UI-LAYOUT-010).
                labelFrom="5xl"
                variant="sense"
                pressed={rollsense}
                data-hint={t('rollsense.view')}
                onClick={() => {
                  if (rollsense) return setView('photos')
                  setView('rollsense')
                  sense.open()
                }}
              />
              {view === 'photos' && (
                <PickChip picks={picks} facets={sense.facets} onOpen={() => setView('rollsense')} onClear={() => setPicks([])} />
              )}
              {view !== 'groups' && (
                // The count gives way last, fitted as a button's words, so a long language never
                // pushes Select and Filters past the edge (UI-LAYOUT-010, en-XA at 1180 px).
                <span className="flex min-w-0 font-medium whitespace-nowrap tabular-nums">
                  {/* RollSense counts within the tab chosen, not the whole library. */}
                  <FitText>
                    {photos.length === (rollsense ? (sense.facets?.total ?? total) : total)
                      ? t('app.photos', { count: photos.length })
                      : t('app.filtered', { shown: photos.length, count: rollsense ? (sense.facets?.total ?? total) : total })}
                  </FitText>
                </span>
              )}
              {view === 'photos' && (
                <KeysInfo lines={[t('app.enterToPreview'), ...t('culling.keysHint').split(' · ')]} />
              )}
              {view !== 'groups' && (
                <div className="ml-auto flex items-center gap-2">
                  {/* Select mode (FR-050): tick photos for the basket, to set aside or to delete;
                      in RollSense too, its actions then take the ticked photos (owner, 2026-11-18). */}
                  <SelectModeButton select={select} />
                  {view === 'photos' && <CullFilterBar filter={filter} onChange={setFilter} />}
                </div>
              )}
            </div>
            {/* RollSense's bar, always there while it is open (owner 2026-11-19): ticking never
                moves the column or the grid; in select mode it stands for the selection bar. */}
            {rollsense && (
              <SenseBar
                count={senseTargets.length}
                live={picks.length > 0 || select.checked.size > 0}
                ticked={select.checked.size > 0}
                onAnalyze={!sense.running && sense.facets && sense.facets.analysed < sense.facets.total ? () => void sense.analyze() : undefined}
                onEdit={() => setView('photos')}
                onBasket={() => void sense.toBasket(senseTargets)}
                onAside={() => void sense.setAside(senseTargets)}
                onDelete={() => void sense.markDelete(senseTargets)}
                select={selectMode ? { onSelectAll: select.tickAll, onClear: select.clear } : undefined}
              />
            )}
            {view !== 'groups' && !rollsense && selectMode && (
              <SelectionBar
                count={select.checked.size}
                elsewhere={select.checked.size - photos.filter((p) => select.checked.has(p.id)).length}
                view={filter.queue ?? 'gallery'}
                onMove={select.move}
                onDatePlace={() => setDatePlaceIds([...select.checked])}
                onPasteSettings={copied ? () => pasteSettings(ticked, false) : undefined}
                onSelectAll={select.tickAll}
                onClear={select.clear}
              />
            )}
            {datePlaceIds && <DatePlaceDialog ids={datePlaceIds} onClose={() => setDatePlaceIds(null)} />}
            {view === 'groups' ? (
              <GroupsView
                bestShots={scopedShots}
                thumbVersions={thumbVersions}
                generation={project.document.generation}
                revision={revision}
              />
            ) : photos.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                <p>{t('app.noMatch')}</p>
                <RemoveButton
                  kind="clear"
                  label={t('app.showAll')}
                  onClick={() => (picks.length > 0 ? setPicks([]) : setFilter({ ...ALL_PHOTOS, folders: filter.folders }))}
                />
              </div>
            ) : (
              <LibraryGrid
                photos={grid.photos}
                thumbVersions={thumbVersions}
                generation={project.document.generation}
                selected={current}
                onSelect={setSelected}
                onOpen={open}
                selectMode={selectMode}
                checked={select.checked}
                onToggle={select.toggle}
                onToggleAll={select.tickAll}
                onHover={setHovered}
                sections={grid.sections}
                menu={{
                  ticked: selectMode ? select.checked : NO_TICKS,
                  view: filter.queue ?? 'gallery',
                  filter: viewFilter,
                  collage: false,
                  onDatePlace: setDatePlaceIds,
                  onError: setMenuError,
                }}
              />
            )}
          </>
        )}
        </PartBoundary>
        </div>
      </main>
      {quickShown.shown && (
        <QuickPreview
          photo={quickShown.shown}
          leaving={quickShown.leaving}
          revision={revision}
          thumbVersion={thumbVersions[quickShown.shown.id] ?? 0}
          generation={project.document.generation}
          checked={select.checked.has(quickShown.shown.id)}
          onClose={quick.close}
        />
      )}
      {/* Every setting of this computer, from any mode (FR-086). */}
      <SettingsWindow />
      {/* A newer version, once per launch, unless turned off (FR-103). */}
      <UpdatePopup />
      <CopySettingsDialog />
      {/* The first launch's welcome (FR-109). */}
      <WelcomeDialog />
      {/* One export dialog for every panel and preview (FR-093). */}
      <ExportDialog exporter={exporter} settings={settings} onSettingsChange={(c) => void update(c)} />
      <PreviewDialog
        photos={photos}
        index={viewing && mode === 'professional' && photos.length > 0 ? current : null}
        revision={revision}
        settings={settings}
        onSettingsChange={(c) => void update(c)}
        onSettingsReload={reload}
        frame={frame}
        fonts={fonts}
        exporter={exporter}
        filter={mode === 'professional' ? proFilter : filter}
        onIndexChange={setSelected}
        onClose={() => setViewing(false)}
        thumbVersions={thumbVersions}
        generation={project.document.generation}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        ticked={ticked}
      />
      <CaptureDialog
        capture={capture}
        settings={settings}
        thumbVersions={thumbVersions}
        generation={project.document.generation}
        onClose={() => closeCapture()}
        onOpenShot={(shot) => closeCapture({ id: shot.id, folder: shot.folder })}
      />
      <DiscardSessionDialog
        count={discarding === null ? null : (folders.find((f) => f.id === discarding)?.count ?? 0)}
        onChoose={chooseForSession}
      />
      <DiscardSessionDialog
        reason="quit"
        count={
          quitting === null
            ? null
            : folders.filter((f) => quitting.includes(f.id)).reduce((n, f) => n + f.count, 0)
        }
        onChoose={(choice) => void chooseForQuit(choice)}
      />
      <NewProjectDialog onAnswer={project.naming} />
      <UnsavedDialog
        name={project.document.name ?? t('project.untitled')}
        onChoose={project.question}
      />
      <RelinkDialog
        missing={project.document.missing}
        open={relinkHiddenFor !== project.document.generation}
        onLocate={(id) => void project.relink(id)}
        onClose={() => setRelinkHiddenFor(project.document.generation)}
      />
      <div className="contents">
      {collageMode ? (
        <CollagePanel
          settings={settings}
          onChange={(c) => void update(c)}
          exporter={exporter}
          filter={viewFilter}
          photoCount={photos.length}
          sheetCount={collage.sheets.length}
          ticked={selectMode ? select.ordered : undefined}
          tickedSheets={selectMode ? tickedSheets(collage.sheets, select.checked) : 0}
          cell={collage.cell}
          cellPhoto={photos.find((p) => p.id === collage.cell?.id)}
          sheetInfo={collage.info ?? undefined}
          customStamps={customStamps}
          revision={revision}
        />
      ) : filter.queue === 'delete' ? (
        <ToDeletePanel shown={photos.map((p) => p.id)} />
      ) : simple ? (
        <SimplePanel
          settings={settings}
          onChange={(c) => void update(c)}
          exporter={exporter}
          basketCount={queueCounts.print}
          customStamps={customStamps}
          folders={filter.folders ?? []}
          revision={revision}
          photoId={photos[current]?.id}
          onSettingsReload={reload}
          cleanup={sense.facets?.cleanup}
          onCleanup={() => {
            setMode('professional')
            setView('rollsense')
            sense.open()
          }}
        />
      ) : rollsense ? (
        <RollSensePanel
          sense={sense}
          picks={picks}
          onPicks={(next) => {
            setPicks(next)
            setSelected(0)
          }}
          onClearFilter={
            filter.flag !== 'all' || filter.minRating > 0 ? () => setFilter({ ...filter, flag: 'all', minRating: 0 }, true) : undefined
          }
        />
      ) : (
      <SettingsPanel
        settings={settings}
        onChange={(c) => void update(c)}
        frame={frame}
        fonts={fonts}
        exporter={exporter}
        photoCount={photos.length}
        folderCount={filter.folders?.length || folders.length}
        customStamps={customStamps}
        filter={mode === 'professional' ? proFilter : filter}
        photo={photos[current]}
        revision={revision}
        ticked={selectMode ? select.ordered : undefined}
      />
      )}
      </div>
      </div>
    </div>
  )
}
