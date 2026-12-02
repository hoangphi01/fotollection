// SPDX-License-Identifier: GPL-3.0-only
import { ChevronUp, FolderPlus, ListChecks, ListFilter, MoreHorizontal, Palette, Printer, Settings, Share, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dock, DockButton, DockDivider } from '@/components/layout/dock'
import { ErrorNotice, NoticeStack } from '@/components/layout/notice-stack'
import { PartBoundary } from '@/components/layout/part-boundary'
import { Sheet } from '@/components/layout/sheet'
import { ListRow } from '@/components/forms/list-row'
import { MenuContent } from '@/components/forms/menu-content'
import { SegmentedToggle } from '@/components/forms/segmented-toggle'
import { HeaderButton, TouchHeader } from '@/components/layout/touch-header'
import { Popover, PopoverTrigger } from '@/components/ui/popover'
import { GroupsView } from '@/features/best-shot/groups-view'
import { CullFilterBar } from '@/features/culling/cull-filter-bar'
import { ExportDialog } from '@/features/export/export-dialog'
import { showExportDialog } from '@/features/export/use-export-dialog'
import { LibraryEmptyState } from '@/features/library/library-empty-state'
import { LibraryGrid, type GridFill } from '@/features/library/library-grid'
import { type ColourPrintTab, useColourPrintTab } from '@/features/look/use-colour-print-tab'
import { MODES } from '@/features/modes/modes'
import { NewProjectDialog, UnsavedDialog } from '@/features/project/project-dialogs'
import { ProCards } from '@/features/settings/settings-panel'
import { useLanguage } from '@/features/settings/use-language'
import { useMotion } from '@/features/settings/use-motion'
import { SettingsWindow } from '@/features/settings-window/settings-window'
import { showSettings } from '@/features/settings-window/use-settings-window'
import { useWorkspace } from '@/features/shell/use-workspace'
import { useStartupScreen } from '@/features/startup/use-startup-screen'
import { PreviewDialog } from '@/features/viewer/preview-dialog'
import { WelcomeDialog } from '@/features/welcome/welcome-dialog'
import type { AppMode, CullFilter } from '@/ipc/bindings'
import { ALL_PHOTOS } from '@/features/culling/filter'
import { CollageView } from '@/features/collage/collage-view'
import { tickedSheets } from '@/features/collage/sheet-cells'
import { SimpleView } from '@/features/simple/simple-view'

/** The phone's grid: three columns 4 px apart, edge to edge, its last row clear of the dock. */
const FILL: GridFill = { columns: 3, gap: 4, header: 40, className: 'p-0 pt-1 pb-[calc(var(--safe-bottom)+var(--spacing-bar)+1rem)]' }

const NO_TICKS: ReadonlySet<number> = new Set()

/** The print basket is what Simple mode exports (FR-048, FR-050). */
const BASKET: CullFilter = { ...ALL_PHOTOS, queue: 'print' }

type SheetName = 'view' | 'print'

/**
 * The phone's own interface (D-040 in the iOS repo, MOBILE_UI_PLAN §2): the desktop's style and
 * workspace (`useWorkspace`), never its layout. A header, the photos edge to edge, dock 2 with
 * the mode chip, its tools and Export, dock 1 over it on a tap of the chip, and the cards in a
 * sheet. Mounted instead of `App` on a touch device in a compact window (`main.tsx`).
 */
export function TouchApp() {
  const { t } = useTranslation()
  useStartupScreen()
  useLanguage()
  useMotion()
  const ws = useWorkspace()
  const { mode, setMode, simple, collageMode, collage, queueCounts, filter, setFilter, view, setView, photos, total, grid, settings, update, reload, frame, history, fonts, exporter, project, scopedShots, revision, setSelected, viewing, setViewing, current, select, selectMode, ticked, open, customStamps, folders, proFilter, viewFilter, thumbVersions, error, importFolder } = ws
  const [sheet, setSheet] = useState<SheetName | null>(null)
  const [modes, setModes] = useState(false)
  const [menu, setMenu] = useState(false)
  const [tab, setTab] = useColourPrintTab('gallery')
  const [dismissed, setDismissed] = useState<string | null>(null)
  const shownError = error !== dismissed ? error : null
  const chosen = MODES.find((m) => m.mode === mode) ?? MODES[2]
  const ModeIcon = chosen?.icon ?? SlidersHorizontal
  // Dock 1 folds on a tap outside the docks (a scroll starts with one) and on Esc (MOBILE_STYLE_RULE §6.1).
  useEffect(() => {
    if (!modes) return
    const fold = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target instanceof Element && e.target.closest('[data-dock]'))) setModes(false)
    }
    window.addEventListener('pointerdown', fold)
    window.addEventListener('keydown', fold)
    return () => {
      window.removeEventListener('pointerdown', fold)
      window.removeEventListener('keydown', fold)
    }
  }, [modes])

  /** A tool opens its sheet, or closes it when it is the one open; dock 1 folds either way. */
  const toggle = (name: SheetName) => {
    setModes(false)
    setSheet((s) => (s === name ? null : name))
  }
  const pickMode = (next: AppMode) => {
    setModes(false)
    setSheet(null)
    setMode(next)
  }
  /** Export as each mode's panel asks it (`ExportSection`): the basket, the sheets, or the photos shown. */
  const exportNow = () => {
    setModes(false)
    if (simple) return showExportDialog({ filter: BASKET, count: queueCounts.print, only: null, ticked: [], collage: false, folderCount: 1 })
    if (collageMode) {
      const sheets = selectMode ? tickedSheets(collage.sheets, select.checked) : 0
      return showExportDialog({ filter: viewFilter, count: sheets || collage.sheets.length, only: null, ticked: sheets ? [...select.ordered] : [], collage: true, folderCount: 1 })
    }
    const picked = ticked ?? []
    showExportDialog({ filter: proFilter, count: picked.length || photos.length, only: null, ticked: [...picked], collage: false, folderCount: filter.folders?.length || folders.length })
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background pr-(--safe-right) pl-(--safe-left) text-foreground select-none">
      <TouchHeader title={project.document.name ?? t('project.untitled')} detail={t('app.photos', { count: photos.length })}>
        {total > 0 && (
          <HeaderButton aria-pressed={selectMode} onClick={() => (selectMode ? select.leave() : select.start())}>
            <ListChecks />
            {t(selectMode ? 'select.done' : 'select.start')}
          </HeaderButton>
        )}
        <Popover open={menu} onOpenChange={setMenu}>
          <PopoverTrigger asChild>
            <HeaderButton size="icon" aria-label={t('touch.more')}>
              <MoreHorizontal />
            </HeaderButton>
          </PopoverTrigger>
          <MenuContent align="end">
            <ListRow
              icon={<FolderPlus />}
              onClick={() => {
                setMenu(false)
                void importFolder()
              }}
            >
              {t('library.openFolder')}
            </ListRow>
            <ListRow
              icon={<Settings />}
              onClick={() => {
                setMenu(false)
                showSettings(null)
              }}
            >
              {t('settingsWindow.title')}
            </ListRow>
          </MenuContent>
        </Popover>
      </TouchHeader>
      <main className="relative flex min-h-0 flex-1 flex-col">
        <NoticeStack>{shownError && <ErrorNotice message={shownError} onDismiss={() => setDismissed(shownError)} />}</NoticeStack>
        <PartBoundary part="main">
          {total === 0 ? (
            <LibraryEmptyState onOpenFolder={() => void importFolder()} />
          ) : collageMode ? (
            // Collage and Simple keep the desktop's views until their phone screens (slices 3 and 5).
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
            <SimpleView photos={photos} index={current} onIndexChange={setSelected} view={filter.queue ?? 'gallery'} revision={revision} queueCounts={queueCounts} />
          ) : view === 'groups' ? (
            <GroupsView bestShots={scopedShots} thumbVersions={thumbVersions} generation={project.document.generation} revision={revision} />
          ) : (
            <LibraryGrid
              photos={grid.photos}
              thumbVersions={thumbVersions}
              generation={project.document.generation}
              selected={current}
              onSelect={(index) => {
                setSelected(index)
                // A tap opens the photo; in select mode it ticks it (the grid does).
                if (!selectMode) open(index)
              }}
              onOpen={open}
              selectMode={selectMode}
              checked={select.checked}
              onToggle={select.toggle}
              onToggleAll={select.tickAll}
              onHover={() => {}}
              sections={grid.sections}
              fill={FILL}
              menu={{ ticked: selectMode ? select.checked : NO_TICKS, view: filter.queue ?? 'gallery', filter: viewFilter, collage: false, onDatePlace: () => {}, onError: () => {} }}
            />
          )}
        </PartBoundary>
      </main>

      {/* Dock 1: the modes, over dock 2 while the chip is open (MOBILE_STYLE_RULE §6.1). */}
      {modes && (
        <div
          data-dock
          className="fixed inset-x-0 bottom-[calc(max(calc(var(--safe-bottom)+2px),8px)+var(--spacing-bar)+0.5rem)] z-40 mx-auto flex h-bar w-[min(21rem,calc(100%-2rem))] animate-in items-center rounded-[1rem] border bg-card px-1.5 lifted motion-in fade-in-0 slide-in-from-bottom-2"
        >
          <SegmentedToggle<AppMode>
            value={mode}
            onChange={pickMode}
            ariaLabel={t('mode.label')}
            options={MODES.map(({ mode: m, icon: Icon }) => ({ value: m, label: t(`mode.${m}`), icon: <Icon /> }))}
          />
        </div>
      )}
      <Dock label={t('touch.tools')}>
        <DockButton wide label={t('touch.chip', { mode: t(`mode.${mode}`) })} icon={<ModeIcon />} open={modes} onClick={() => setModes((o) => !o)}>
          <ChevronUp className="size-4!" />
        </DockButton>
        <DockDivider />
        {/* Pro's tools (MOBILE_STYLE_RULE §6.1); RollSense joins in slice 6, Simple's and
            Collage's tools with their screens. */}
        {mode === 'professional' && (
          <>
            <DockButton label={t('bestShot.view')} icon={<ListFilter />} open={sheet === 'view'} onClick={() => toggle('view')} />
            <DockButton label={t('inspector.print')} icon={<Printer />} open={sheet === 'print'} onClick={() => toggle('print')} />
            <DockDivider />
          </>
        )}
        <DockButton wide variant="default" label={t('export.button')} icon={<Share />} onClick={exportNow} />
      </Dock>

      <Sheet open={sheet === 'view'} onOpenChange={(o) => !o && setSheet(null)} title={t('bestShot.view')}>
        <SegmentedToggle<'photos' | 'groups'>
          value={view === 'rollsense' ? undefined : view}
          onChange={setView}
          ariaLabel={t('bestShot.view')}
          options={[
            { value: 'photos', label: t('bestShot.viewPhotos') },
            { value: 'groups', label: t('bestShot.viewGroups', { count: scopedShots.groups.length }) },
          ]}
        />
        <CullFilterBar filter={filter} onChange={setFilter} />
      </Sheet>
      <Sheet
        open={sheet === 'print'}
        onOpenChange={(o) => !o && setSheet(null)}
        title={tab === 'colour' ? t('inspector.colour') : t('inspector.print')}
        trailing={
          <SegmentedToggle<ColourPrintTab>
            fit
            value={tab}
            onChange={setTab}
            ariaLabel={t('inspector.tabs')}
            options={[
              // Icons only: the title already names the tab.
              { value: 'colour', label: <Palette />, ariaLabel: t('inspector.colour') },
              { value: 'print', label: <Printer />, ariaLabel: t('inspector.print') },
            ]}
          />
        }
      >
        <ProCards
          tab={tab}
          settings={settings}
          onChange={(c) => void update(c)}
          frame={frame}
          fonts={fonts}
          photoCount={photos.length}
          customStamps={customStamps}
          filter={proFilter}
          photo={photos[current]}
          revision={revision}
          ticked={selectMode ? select.ordered : undefined}
        />
      </Sheet>

      <SettingsWindow />
      <WelcomeDialog />
      <ExportDialog exporter={exporter} settings={settings} onSettingsChange={(c) => void update(c)} />
      <PreviewDialog
        photos={photos}
        index={viewing && photos.length > 0 ? current : null}
        revision={revision}
        settings={settings}
        onSettingsChange={(c) => void update(c)}
        onSettingsReload={reload}
        frame={frame}
        fonts={fonts}
        exporter={exporter}
        filter={proFilter}
        onIndexChange={setSelected}
        onClose={() => setViewing(false)}
        thumbVersions={thumbVersions}
        generation={project.document.generation}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        ticked={ticked}
      />
      <NewProjectDialog onAnswer={project.naming} />
      <UnsavedDialog name={project.document.name ?? t('project.untitled')} onChoose={project.question} />
    </div>
  )
}
