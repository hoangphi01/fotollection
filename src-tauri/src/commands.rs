// SPDX-License-Identifier: GPL-3.0-only
//! IPC commands. Contract documented in docs/ARCHITECTURE.md §6.
//!
//! File system paths never come from the webview: folders are chosen through dialogs
//! opened here in Rust, or dropped onto the window (SECURITY.md §2).

// Tauri injects `State`, `AppHandle` and arguments by value.
#![allow(clippy::needless_pass_by_value)]

use fotollection_core::lock::Mutex;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};
use std::time::{Duration, Instant};

use fotollection_core::PrintSize;
use fotollection_core::cancel::CancellationToken;
use fotollection_core::codec::image_dimensions;
use fotollection_core::export::{EXPORT_QUALITY, ExportOptions, default_inflight, run_export};
use fotollection_core::frame::{CameraProfile, FrameSettings, LogoKind};
use fotollection_core::import::{self, ImportedFile};
use std::collections::{HashMap, HashSet};

use fotollection_core::library::{
    CameraClock, ClockError, CullFilter, Flag, PhotoEdits, PhotoId, PhotoRecord, PhotoSummary,
    flags,
};
use fotollection_core::logo;
use fotollection_core::looks::LookSettings;
use fotollection_core::metadata;
use fotollection_core::plan::{CropFrame, DpiBand, FrameRequest, PlanInput, plan};
use fotollection_core::print_advice::{self, PrintAdvice};
use fotollection_core::settings::{RenderSettings, UiSettings};
use fotollection_core::thumbs;
use rayon::prelude::*;
use serde::Serialize;
use specta::Type;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_specta::Event;

use crate::events::{
    ExportFinished, ExportProgress, LibraryChanged, RevisionChanged, StartupFinished, TaskKind,
    TaskProgress, ThumbReady,
};
use crate::state::{AppState, IpcError};

#[derive(Debug, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub app_version: String,
    pub core_version: String,
    /// `macos`, `windows` or `linux`: Windows draws its own title bar (FR-052).
    pub os: String,
}

/// Whether start-up is over, for a UI that loaded after the `StartupFinished` event (FR-060).
#[tauri::command]
#[specta::specta]
pub fn startup_finished(state: State<'_, AppState>) -> bool {
    state.startup_done.load(Ordering::Relaxed)
}

/// Marks start-up as over and tells the UI, so the start-up screen fades out (FR-060).
pub fn finish_startup(app: &AppHandle) {
    app.state::<AppState>()
        .startup_done
        .store(true, Ordering::Relaxed);
    crate::timing::mark(&crate::timing::STARTUP_DONE, "session restored");
    let _ = StartupFinished.emit(app);
    // Shots left by a run that ended without saving them come back as tabs (ADR-0028).
    let app = app.clone();
    fotollection_core::supervise::spawn(
        "reopen-sessions",
        move || crate::camera::reopen_sessions(&app),
        || {},
    );
}

/// Versions shown in the About section.
#[tauri::command]
#[specta::specta]
pub fn app_info() -> AppInfo {
    AppInfo {
        app_version: env!("CARGO_PKG_VERSION").to_owned(),
        core_version: fotollection_core::VERSION.to_owned(),
        os: std::env::consts::OS.to_owned(),
    }
}

/// Supported print sizes for the settings panel (FR-006).
#[tauri::command]
#[specta::specta]
pub fn list_print_sizes() -> Vec<PrintSize> {
    PrintSize::ALL.to_vec()
}

#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct RejectedSummary {
    pub file_name: String,
    pub code: String,
    /// Its `ERR-` code (`docs/ERROR_CONTROL.md`).
    pub err: String,
}

#[derive(Debug, Clone, Default, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct ImportSummary {
    pub added: u32,
    pub duplicates: u32,
    /// Up to 50 rejected files, with their reason codes.
    pub rejected: Vec<RejectedSummary>,
    pub rejected_total: u32,
    /// New photos that took their stars or reject flag from an XMP sidecar (FR-058).
    pub from_xmp: u32,
}

const MAX_REPORTED_REJECTIONS: usize = 50;

/// A file found on import, with its metadata and its XMP sidecar, if any (FR-058).
type ReadFile = (
    ImportedFile,
    metadata::PhotoMeta,
    Option<fotollection_core::xmp::Sidecar>,
);

/// Lets progress events through at most ~30 times per second, plus the final one
/// (ARCHITECTURE.md §5).
#[derive(Default)]
struct Throttle(Mutex<Option<Instant>>);

impl Throttle {
    fn due(&self, done: u32, total: u32) -> bool {
        self.0.lock().is_ok_and(|mut last| {
            let due =
                done >= total || last.is_none_or(|t| t.elapsed() >= Duration::from_millis(33));
            if due {
                *last = Some(Instant::now());
            }
            due
        })
    }
}

/// Counts finished items and emits throttled `TaskProgress` events.
pub(crate) fn progress_reporter(
    app: &AppHandle,
    task: TaskKind,
    total: u32,
) -> impl Fn() + Sync + '_ {
    let done = AtomicU32::new(0);
    let throttle = Throttle::default();
    let _ = TaskProgress {
        task,
        done: 0,
        total,
    }
    .emit(app);
    move || {
        let n = done.fetch_add(1, Ordering::Relaxed) + 1;
        if throttle.due(n, total) {
            let _ = TaskProgress {
                task,
                done: n,
                total,
            }
            .emit(app);
        }
    }
}

/// Imports folders and/or files (FR-001, FR-002). Used by the dialog and by drag-and-drop.
pub fn import_paths(app: &AppHandle, paths: Vec<PathBuf>) -> ImportSummary {
    import_paths_with(app, paths, true)
}

/// `import_paths`, listing a folder's subfolders only when `recursive` (FR-054 opens one
/// photo's folder without walking everything below it).
pub fn import_paths_with(app: &AppHandle, paths: Vec<PathBuf>, recursive: bool) -> ImportSummary {
    let state = app.state::<AppState>();
    let mut summary = ImportSummary::default();
    let mut new_ids = Vec::new();

    for root in paths {
        let (folder_root, scan) = if root.is_dir() {
            (root.clone(), import::scan_with(&root, recursive))
        } else {
            let parent = root.parent().map(PathBuf::from).unwrap_or_default();
            let mut scan = import::ScanResult::default();
            match import::check_file(&root) {
                Ok(file) => scan.accepted.push(file),
                Err(reason) => scan.rejected.push(import::RejectedFile {
                    path: root.clone(),
                    reason,
                }),
            }
            (parent, scan)
        };

        // EXIF reads are independent and I/O-bound: do them in parallel.
        let total = u32::try_from(scan.accepted.len()).unwrap_or(u32::MAX);
        let tick = progress_reporter(app, TaskKind::Import, total);
        // A sidecar next to the photo (FR-058) is two file checks, about 1 µs (RESULT §14).
        let with_meta: Vec<ReadFile> = state.background_pool.install(|| {
            scan.accepted
                .into_par_iter()
                .map(|file| {
                    let meta = metadata::read_path(&file.path);
                    let sidecar = fotollection_core::xmp::read_for(&file.path);
                    tick();
                    (file, meta, sidecar)
                })
                .collect()
        });

        if let Ok(mut library) = state.library.write() {
            let folder = library.add_folder(&folder_root);
            for (file, meta, sidecar) in &with_meta {
                match library.push(folder, file, meta) {
                    Some(id) => {
                        summary.added += 1;
                        new_ids.push(id);
                        // Stars and rejects from Lightroom and co. A project restored
                        // afterwards still wins, so Fotollection's own work is never lost.
                        if let Some(sidecar) = sidecar.filter(|s| s.stars.is_some() || s.rejected) {
                            library.set_edits(
                                id,
                                PhotoEdits {
                                    rating: sidecar.stars.unwrap_or(0),
                                    flag: sidecar.rejected.then_some(Flag::Reject),
                                    ..PhotoEdits::default()
                                },
                            );
                            summary.from_xmp += 1;
                        }
                    }
                    None => summary.duplicates += 1,
                }
            }
        }
        summary.rejected_total += u32::try_from(scan.rejected.len()).unwrap_or(u32::MAX);
        for rejected in scan.rejected {
            if summary.rejected.len() >= MAX_REPORTED_REJECTIONS {
                break;
            }
            summary.rejected.push(RejectedSummary {
                file_name: file_name(&rejected.path),
                code: rejected.reason.code().to_owned(),
                err: fotollection_core::errors::err_code(rejected.reason.code()).to_owned(),
            });
        }
    }

    let count = state
        .library
        .read()
        .map_or(0, |l| u32::try_from(l.len()).unwrap_or(u32::MAX));
    if state.ensure_camera_profiles() {
        state.persist();
    }
    // A refresh that finds nothing new changes nothing.
    if summary.added > 0 {
        state
            .project_dirty
            .store(true, std::sync::atomic::Ordering::Relaxed);
        state.mark_edited();
    }
    crate::document::emit(app);
    let _ = LibraryChanged { count }.emit(app);
    warm_thumbnails(app, new_ids);
    summary
}

fn file_name(path: &std::path::Path) -> String {
    path.file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default()
}

/// A photo's thumbnail as the grid shows it (FR-114, ADR-0047): the plain T1 through the
/// colour of its look (its own, or the shared one it follows; a RAW's linear sliders left out,
/// as its preview's), from memory or made now. Without a look, the T1 as it is.
pub fn shown_thumbnail_bytes(state: &AppState, id: PhotoId) -> Option<Vec<u8>> {
    let plain = thumbnail_bytes(state, id)?;
    let record = state.library.read().ok()?.record(id)?;
    let settings = state.settings.read().ok()?.0.clone();
    let look = fotollection_core::preview::split_look(&record, &settings).1;
    match state
        .look_thumbs
        .get(id, &plain, &look, state.codec.as_ref())
    {
        Ok(bytes) => Some(bytes.as_ref().clone()),
        // A thumbnail that cannot be coloured is still shown, plain.
        Err(_) => Some(plain),
    }
}

/// After a look was given to many photos (FR-114): their coloured thumbnails made on the
/// background pool, the import's progress bar following (`TaskKind::Looks`); a newer batch
/// stops this one. The grid asks for them as it scrolls, and finds them made.
pub(crate) fn warm_look_thumbnails(app: &AppHandle, ids: Vec<PhotoId>) {
    if ids.is_empty() {
        return;
    }
    let app = app.clone();
    let total = u32::try_from(ids.len()).unwrap_or(u32::MAX);
    let ended = task_ended(&app, TaskKind::Looks, total);
    fotollection_core::supervise::spawn(
        "look-thumbs",
        move || {
            let state = app.state::<AppState>();
            let batch = state.look_warm.fetch_add(1, Ordering::SeqCst) + 1;
            let tick = progress_reporter(&app, TaskKind::Looks, total);
            state.background_pool.install(|| {
                ids.par_iter().for_each(|&id| {
                    if state.look_warm.load(Ordering::SeqCst) == batch {
                        let _ = shown_thumbnail_bytes(&state, id);
                    }
                    tick();
                });
            });
        },
        ended,
    );
}

/// The end of a task's progress, sent when its thread dies (ADR-0048), so its bar never
/// stays on screen.
fn task_ended(app: &AppHandle, task: TaskKind, total: u32) -> impl FnOnce() + Send + 'static {
    let app = app.clone();
    move || {
        let _ = TaskProgress {
            task,
            done: total,
            total,
        }
        .emit(&app);
    }
}

/// Generates T1 thumbnails in the background, low priority (OPTIMIZATION.md §4.1).
fn warm_thumbnails(app: &AppHandle, ids: Vec<PhotoId>) {
    if ids.is_empty() {
        return;
    }
    let app = app.clone();
    let total = u32::try_from(ids.len()).unwrap_or(u32::MAX);
    let ended = task_ended(&app, TaskKind::Thumbnails, total);
    fotollection_core::supervise::spawn(
        "thumbnails",
        move || {
            let state = app.state::<AppState>();
            let tick = progress_reporter(&app, TaskKind::Thumbnails, total);
            state.background_pool.install(|| {
                ids.par_iter().for_each(|&id| {
                    let record = state.library.read().ok().and_then(|l| l.record(id));
                    if let Some(record) = record
                        && state.thumbs.cached_t1(&record).is_none()
                        && background(|| state.thumbs.make_t1(&record, state.codec.as_ref()))
                            .is_ok()
                    {
                        let _ = ThumbReady { id }.emit(&app);
                    }
                    tick();
                });
            });
            warm_standard_previews(&app, &ids);
            // New thumbnails and previews may push the cache past its limit (DATABASE.md §8).
            crate::cache::prune_in_background(&app);
        },
        ended,
    );
}

/// Runs `work` behind anything the user is waiting for: its RAW develops wait while the
/// photo on screen needs one (FR-091).
fn background<T>(work: impl FnOnce() -> T) -> T {
    fotollection_core::raw::with_priority(fotollection_core::raw::Priority::Background, work)
}

/// Makes the standard previews of `ids` on disk after their thumbnails (FR-091, ADR-0041):
/// a click on any of them then opens from disk instead of decoding. Behind the photo on
/// screen, paused while an export or an analysis runs, stopped when another library comes.
///
/// One photo at a time on the caller's plain thread, never on a pool: it waits while a job
/// runs, and a pool thread that waits can be the one the job itself needs. On the background
/// pool, an analysis waiting for its own parallel work took up a photo of this pass, which then
/// waited for the analysis to end: both hung (LESSONS 2026-11-06).
fn warm_standard_previews(app: &AppHandle, ids: &[PhotoId]) {
    let state = app.state::<AppState>();
    let generation = state.library_generation.load(Ordering::SeqCst);
    let current = || state.library_generation.load(Ordering::SeqCst) == generation;
    let total = u32::try_from(ids.len()).unwrap_or(u32::MAX);
    let tick = progress_reporter(app, TaskKind::Previews, total);
    let mut made = 0;
    for &id in ids {
        // An export or an analysis first: a preview made now would only slow it.
        while current() && state.jobs.lock().is_ok_and(|j| !j.is_empty()) {
            std::thread::sleep(std::time::Duration::from_millis(500));
        }
        if !current() {
            return;
        }
        // Turned off in the Settings window (FR-086): the rest waits for next time.
        let enabled = state.ui.read().is_ok_and(|u| u.prepare_previews);
        let record = state.library.read().ok().and_then(|l| l.record(id));
        let settings = state.settings.read().ok().map(|s| s.0.clone());
        if enabled
            && let (Some(record), Some(settings)) = (record, settings)
            && background(|| {
                state
                    .previews
                    .ensure_standard(&record, &settings, state.codec.as_ref(), &current)
            })
            .unwrap_or(false)
        {
            made += 1;
            // The limit holds during a long pass too, not only after it (audit 2026-11-06).
            if made % PRUNE_EVERY == 0 {
                crate::cache::prune(&state);
            }
        }
        tick();
    }
}

/// Standard previews made between two checks of the cache limit: about 70 MB.
const PRUNE_EVERY: usize = 100;

/// Loads the photos about to be shown into memory, from their standard previews (FR-091):
/// the preview asks for the next ones in the direction of travel once its photo is on
/// screen. A newer request replaces an older one; one worker runs them behind the photo on
/// screen (`prefetch.rs`).
#[tauri::command]
#[specta::specta]
pub fn prefetch_previews(app: AppHandle, ids: Vec<PhotoId>) {
    crate::prefetch::request(&app, ids);
}

/// Scans the library's folders again and adds photos that appeared since (FR-001). Photos
/// already in the library are recognised and keep every edit; nothing is re-imported.
#[tauri::command]
#[specta::specta]
pub async fn refresh_library(app: AppHandle) -> Result<ImportSummary, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let folders = app
            .state::<AppState>()
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .folders()
            .iter()
            .filter(|f| f.is_dir())
            .cloned()
            .collect();
        Ok(import_paths(&app, folders))
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// The system's folder picker. Desktop only: a phone has no folders, so there it picks
/// nothing and the caller does as if cancelled (the iOS app takes photos from Photos instead).
pub(crate) fn pick_folder<R: tauri::Runtime>(
    dialog: tauri_plugin_dialog::FileDialogBuilder<R>,
) -> Option<std::path::PathBuf> {
    #[cfg(desktop)]
    {
        dialog
            .blocking_pick_folder()
            .and_then(|p| p.into_path().ok())
    }
    #[cfg(mobile)]
    {
        let _ = dialog;
        None
    }
}

/// Opens a folder dialog and imports the chosen folder. `None` if the user cancelled.
#[tauri::command]
#[specta::specta]
pub async fn pick_and_import_folder(app: AppHandle) -> Result<Option<ImportSummary>, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let picked = pick_folder(app.dialog().file().set_title("Open a folder of photos"));
        let Some(path) = picked else {
            return Ok(None);
        };
        Ok(Some(import_paths(&app, vec![path])))
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PhotoList {
    /// The photos kept by the filter, in capture order.
    pub photos: Vec<PhotoSummary>,
    /// All photos in the library, filtered or not.
    pub total: u32,
    /// Photos with their own stamp or line set in the preview (FR-044, FR-036), for the Reset
    /// button.
    pub custom_stamps: u32,
    /// Every source folder with its own count, whatever the filter (FR-056).
    pub folders: Vec<fotollection_core::library::FolderSummary>,
    /// Photos in each holding area (FR-050, FR-141).
    pub queue_counts: fotollection_core::library::QueueCounts,
}

/// The photos kept by `filter`, ordered by capture time (FR-003, FR-022).
#[tauri::command]
#[specta::specta]
pub fn list_photos(state: State<'_, AppState>, filter: CullFilter) -> Result<PhotoList, IpcError> {
    let library = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    // The right column's count is the folders shown's (owner, 2026-11-19).
    let custom_stamps = library.custom_stamps_in(&filter.folders).len();
    // Each photo's colour key (FR-114): its own look, or the shared one it follows.
    let settings = state
        .settings
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .0
        .clone();
    let mut photos = library.summaries(&filter);
    for photo in &mut photos {
        if let Some(record) = library.record(photo.id) {
            photo.look = fotollection_core::preview::split_look(&record, &settings)
                .1
                .colour_key();
        }
    }
    Ok(PhotoList {
        photos,
        total: u32::try_from(library.len()).unwrap_or(u32::MAX),
        custom_stamps: u32::try_from(custom_stamps).unwrap_or(u32::MAX),
        folders: library.folder_summaries(),
        queue_counts: library.queue_counts(),
    })
}

/// One photo's stamp as the preview edits it (FR-044).
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PhotoStamp {
    /// The stamp this photo prints with: its own, or the settings'.
    pub stamp: fotollection_core::settings::StampSettings,
    /// True when the photo has its own stamp or its own line under the date.
    pub custom: bool,
    /// The photo's own line under the date (FR-036), already in `stamp`; `None` uses the
    /// stamp's.
    pub caption: Option<String>,
}

#[tauri::command]
#[specta::specta]
pub fn get_photo_stamp(state: State<'_, AppState>, id: PhotoId) -> Result<PhotoStamp, IpcError> {
    let library = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    if library.record(id).is_none() {
        return Err(IpcError::new("photo.unknown", "Unknown photo"));
    }
    let edits = library.edits(id);
    let custom = edits.stamp.is_some() || edits.caption.is_some();
    let mut stamp = match edits.stamp {
        Some(stamp) => stamp,
        None => state
            .settings
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .0
            .stamp
            .clone(),
    };
    if let Some(caption) = &edits.caption {
        caption.clone_into(&mut stamp.caption);
    }
    Ok(PhotoStamp {
        stamp,
        custom,
        caption: edits.caption,
    })
}

/// Gives one photo its own stamp, or (`None`) makes it follow the settings again; undoable.
/// Either way its own line goes: an own stamp carries its line.
#[tauri::command]
#[specta::specta]
pub fn set_photo_stamp(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    stamp: Option<fotollection_core::settings::StampSettings>,
) -> Result<HistoryState, IpcError> {
    if let Some(s) = &stamp {
        s.validate()
            .map_err(|e| IpcError::new("settings.invalid", e.to_string()))?;
    }
    edit_photos(&app, &state, &[id], |_, e| {
        e.stamp.clone_from(&stamp);
        e.caption = None;
    })
}

/// Gives photos their own line under the date (FR-036), or (`None`) the stamp's again, in
/// one undoable step. The rest of their stamp still follows the settings.
#[tauri::command]
#[specta::specta]
pub fn set_photo_caption(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    caption: Option<String>,
) -> Result<HistoryState, IpcError> {
    if let Some(caption) = &caption {
        fotollection_core::settings::validate_caption(caption)
            .map_err(|e| IpcError::new("settings.invalid", e.to_string()))?;
    }
    edit_photos(&app, &state, &ids, |_, e| e.caption.clone_from(&caption))
}

/// The text typed on a photo's postcard (FR-073): its message and address, empty when none.
#[tauri::command]
#[specta::specta]
pub fn get_postcard_text(
    state: State<'_, AppState>,
    id: PhotoId,
) -> Result<fotollection_core::library::PostcardText, IpcError> {
    let library = state.library.read().map_err(crate::document::poisoned)?;
    library
        .record(id)
        .map(|r| r.edits.postcard.unwrap_or_default())
        .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))
}

/// Types one part of a photo's postcard (FR-073), its message or its address; `None`, or
/// only blanks, leaves that part's lines blank for handwriting. One undoable step; checked
/// here, never trusted from the UI.
#[tauri::command]
#[specta::specta]
pub fn set_postcard_text(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    part: fotollection_core::settings::PostcardPart,
    text: Option<String>,
) -> Result<HistoryState, IpcError> {
    let text = text.unwrap_or_default();
    if !fotollection_core::settings::validate_postcard(part, &text) {
        let (chars, lines) = part.limits();
        return Err(IpcError::new(
            "postcard.text_invalid",
            format!(
                "the postcard text has more than {chars} characters or {lines} lines, or a control character"
            ),
        ));
    }
    let history = edit_photos(&app, &state, &[id], |_, e| {
        crate::collage::set_part(e, part, &text);
    })?;
    // Not remembered here: the field saves while it is typed, so this sees drafts; the UI
    // asks `remember_postcard_address` once the field is left (FR-077).
    Ok(history)
}

/// Sets the recipient of a photo's Japanese or Korean card (FR-130, FR-132, FR-133), the card
/// for `country` only: its code, places, line and name, filled by `AddAssist` or typed; `None`,
/// or a blank one, clears it. The other country's recipient and the European card's address are
/// kept (owner, 2026-11-15). One undoable step; checked here, never trusted from the UI.
#[tauri::command]
#[specta::specta]
pub fn set_postcard_address(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    country: fotollection_core::addassist::Country,
    address: Option<fotollection_core::addassist::Address>,
) -> Result<HistoryState, IpcError> {
    if address
        .as_ref()
        .is_some_and(|a| !a.is_valid() || a.country != country)
    {
        return Err(IpcError::new(
            "postcard.text_invalid",
            "the address has a field that is too long, a control character, a code of the wrong length or another country",
        ));
    }
    edit_photos(&app, &state, &[id], |_, e| {
        let mut text = e.postcard.take().unwrap_or_default();
        text.set_recipient(country, address.clone());
        e.postcard = text.sanitized();
    })
}

/// "Apply to all" in the preview: this photo's stamp becomes the setting for every photo,
/// and no photo keeps its own any more (the photo edits are one undoable step).
#[tauri::command]
#[specta::specta]
pub fn apply_stamp_to_all(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
) -> Result<HistoryState, IpcError> {
    let stamp = get_photo_stamp(state.clone(), id)?.stamp;
    state
        .settings
        .write()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .0
        .stamp = stamp;
    state.persist();
    reset_photo_stamps(app, state, Vec::new())
}

/// "Reset" in the gallery: every photo of `folders` (all when empty) follows the settings' stamp
/// again; undoable.
#[tauri::command]
#[specta::specta]
pub fn reset_photo_stamps(
    app: AppHandle,
    state: State<'_, AppState>,
    folders: Vec<u16>,
) -> Result<HistoryState, IpcError> {
    let ids: Vec<PhotoId> = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .custom_stamps_in(&folders);
    if ids.is_empty() {
        return Ok(changed(&app, &state));
    }
    edit_photos(&app, &state, &ids, |_, e| {
        e.stamp = None;
        e.caption = None;
    })
}

/// One photo's colour look as the preview edits it (FR-079).
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PhotoLook {
    /// The look this photo prints with: its own, or the settings'.
    pub look: LookSettings,
    /// True when the photo has its own look.
    pub custom: bool,
    /// How the photo is finished when it is a camera RAW (FR-072, ADR-0040); `None` for any
    /// other file, which has no such choice.
    pub raw: Option<fotollection_core::raw::RawLook>,
}

#[tauri::command]
#[specta::specta]
pub fn get_photo_look(state: State<'_, AppState>, id: PhotoId) -> Result<PhotoLook, IpcError> {
    let library = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    let Some(summary) = library.summary(id) else {
        return Err(IpcError::new("photo.unknown", "Unknown photo"));
    };
    let raw = summary.raw.then_some(summary.raw_look);
    if let Some(look) = library.edits(id).look {
        return Ok(PhotoLook {
            look,
            custom: true,
            raw,
        });
    }
    drop(library);
    let look = state
        .settings
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .0
        .look
        .clone();
    Ok(PhotoLook {
        look,
        custom: false,
        raw,
    })
}

/// Gives one photo its own look, or (`None`) makes it follow the settings again; undoable.
/// With `amend`, folded into the previous step of the same photo: a slider's drag sends
/// many values and is undone in one go (FR-079, as the crop's drag).
#[tauri::command]
#[specta::specta]
pub fn set_photo_look(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    look: Option<LookSettings>,
    amend: bool,
) -> Result<HistoryState, IpcError> {
    let look = look.map(LookSettings::sanitized);
    {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        if library.record(id).is_none() {
            return Err(IpcError::new("photo.unknown", "Unknown photo"));
        }
        let mut edits = library.edits(id);
        edits.look = look;
        let mut history = state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        if amend {
            history.amend(&mut library, &[(id, edits)]);
        } else {
            history.apply(&mut library, &[(id, edits)]);
        }
    }
    Ok(changed(&app, &state))
}

/// One look for both photos of a collage sheet (FR-079, owner 2026-11-07: with no photo
/// picked, the colour cards edit the whole sheet): each photo gets the same look, its own,
/// in one undo step; `amend` folds a slider's drag into it. One or two distinct photos.
#[tauri::command]
#[specta::specta]
pub fn set_sheet_look(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    look: LookSettings,
    amend: bool,
) -> Result<HistoryState, IpcError> {
    if ids.is_empty() || ids.len() > 2 || ids.first() == ids.get(1) {
        return Err(IpcError::new(
            "photo.invalid_selection",
            "a sheet holds one or two photos",
        ));
    }
    let look = look.sanitized();
    {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        let mut changes = Vec::with_capacity(ids.len());
        for &id in &ids {
            if library.record(id).is_none() {
                return Err(IpcError::new("photo.unknown", "Unknown photo"));
            }
            let mut edits = library.edits(id);
            edits.look = Some(look.clone());
            changes.push((id, edits));
        }
        let mut history = state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        if amend {
            history.amend(&mut library, &changes);
        } else {
            history.apply(&mut library, &changes);
        }
    }
    Ok(changed(&app, &state))
}

/// How a camera RAW photo is finished (FR-072, ADR-0040): neutral or like the camera's JPEG.
/// One undoable step; the preview, the sheets and the export follow from the new revision.
#[tauri::command]
#[specta::specta]
pub fn set_raw_look(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    look: fotollection_core::raw::RawLook,
) -> Result<HistoryState, IpcError> {
    edit_photos(&app, &state, &[id], |_, e| {
        e.raw_look = (look != fotollection_core::raw::RawLook::Neutral).then_some(look);
    })
}

/// "Apply to all RAW photos": every camera RAW of the library finished as `look`, one
/// undoable step.
#[tauri::command]
#[specta::specta]
pub fn apply_raw_look_to_all(
    app: AppHandle,
    state: State<'_, AppState>,
    look: fotollection_core::raw::RawLook,
) -> Result<HistoryState, IpcError> {
    let ids: Vec<PhotoId> = {
        let library = state
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        library
            .sorted_ids()
            .into_iter()
            .filter(|&id| {
                library
                    .summary(id)
                    .is_some_and(|s| s.raw && s.raw_look != look)
            })
            .collect()
    };
    if ids.is_empty() {
        return Ok(changed(&app, &state));
    }
    edit_photos(&app, &state, &ids, |_, e| {
        e.raw_look = (look != fotollection_core::raw::RawLook::Neutral).then_some(look);
    })
}

/// "Apply to all" in the preview: this photo's look becomes the setting for every photo,
/// and no photo keeps its own any more (the photo edits are one undoable step).
#[tauri::command]
#[specta::specta]
pub fn apply_look_to_all(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
) -> Result<HistoryState, IpcError> {
    let look = get_photo_look(state.clone(), id)?.look;
    {
        let mut settings = state
            .settings
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        settings.0.look = look;
        settings.1 = settings.1.wrapping_add(1);
    }
    state.persist();
    let ids: Vec<PhotoId> = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .edited()
        .filter(|(_, e)| e.look.is_some())
        .map(|(id, _)| id)
        .collect();
    if ids.is_empty() {
        return Ok(changed(&app, &state));
    }
    edit_photos(&app, &state, &ids, |_, e| e.look = None)
}

#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SettingsState {
    pub settings: RenderSettings,
    /// Bumps on every change; previews use it to refresh.
    pub revision: u32,
}

#[tauri::command]
#[specta::specta]
pub fn get_settings(state: State<'_, AppState>) -> Result<SettingsState, IpcError> {
    let guard = state
        .settings
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    Ok(SettingsState {
        settings: guard.0.clone(),
        revision: guard.1,
    })
}

/// Validates and applies render settings (SECURITY.md §2: validate all IPC input).
#[tauri::command]
#[specta::specta]
pub fn set_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    mut settings: RenderSettings,
) -> Result<SettingsState, IpcError> {
    // A custom share size from the webview is clamped here (FR-053).
    settings.export_target = settings.export_target.sanitized();
    settings.collage = settings.collage.sanitized();
    settings.share_fill = settings.share_fill.sanitized();
    settings.look = settings.look.sanitized();
    settings
        .validate()
        .map_err(|e| IpcError::new("settings.invalid", e.to_string()))?;
    // The card follows the interface's language, never the webview (FR-130, FR-132).
    let language = state
        .ui
        .read()
        .map_or(fotollection_core::settings::Language::En, |u| u.language);
    settings.collage.postcard.card = settings.collage.postcard.destination_for(language);
    let mut guard = state
        .settings
        .write()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    // Postcards hold one photo a sheet (FR-073): switching them pairs the photos again, so
    // the sheet lists are told once the new setting is in place.
    let regrouped = guard.0.collage.postcard.enabled != settings.collage.postcard.enabled;
    // The shared look colours the thumbnails of every photo without its own (FR-114): their
    // keys change, so the grid is told too.
    let recoloured = guard.0.look.colour_key() != settings.look.colour_key();
    guard.0 = settings;
    guard.1 = guard.1.wrapping_add(1);
    let result = SettingsState {
        settings: guard.0.clone(),
        revision: guard.1,
    };
    drop(guard);
    state.persist();
    if regrouped || recoloured {
        let count = state
            .library
            .read()
            .map_or(0, |l| u32::try_from(l.len()).unwrap_or(u32::MAX));
        let _ = LibraryChanged { count }.emit(&app);
    }
    Ok(result)
}

/// Chooses the export destination with a Rust-side dialog. Returns its display path.
/// Interface preferences of this machine (FR-020).
#[tauri::command]
#[specta::specta]
pub fn get_ui_settings(state: State<'_, AppState>) -> Result<UiSettings, IpcError> {
    state
        .ui
        .read()
        .map(|ui| ui.clone())
        .map_err(|e| IpcError::internal(e.to_string()))
}

/// Changes the interface language; the typed enum is the validation (FR-020).
#[tauri::command]
#[specta::specta]
pub fn set_ui_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    ui: UiSettings,
) -> Result<UiSettings, IpcError> {
    // Validated here, whatever the webview sent (SECURITY.md §2).
    let mut ui = crate::places::apply_home_zone(&state, ui)?;
    let mut current = state
        .ui
        .write()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    // A folder to export into comes only from Rust's own dialog (`pick_export_folder`): the
    // webview may clear it or send it back unchanged, never name another path (SECURITY §2).
    if ui.export_destination.is_some() && ui.export_destination != current.export_destination {
        ui.export_destination
            .clone_from(&current.export_destination);
    }
    let before = std::mem::replace(&mut *current, ui.clone());
    drop(current);
    // The print's "fotollection.org" shows in previews as it prints (FR-121).
    if before.print_credit != ui.print_credit {
        state.sync_print_credit();
        refresh_previews(&app, &state);
    }
    // A new language may make another card (FR-130, FR-132): the sheets draw it at once.
    if before.language != ui.language && state.resolve_card() {
        refresh_previews(&app, &state);
    }
    // The previews' memory and the cache's limit follow at once (FR-086).
    if before.preview_memory_percent != ui.preview_memory_percent {
        state
            .previews
            .set_budget(fotollection_core::preview::machine_budget(
                ui.preview_memory_percent,
            ));
    }
    if before.cache_limit_gb > ui.cache_limit_gb {
        crate::cache::prune_in_background(&app);
    }
    // A per-machine preference: not an edit of the document.
    state.save_settings();
    apply_window_theme(&app, ui.theme);
    crate::menu::refresh(&app, ui.language);
    crate::document::emit(&app);
    Ok(ui)
}

/// Gives the native window (title bar, scroll bars, the webview's colour scheme) the chosen
/// theme; `System` follows the operating system (FR-052).
pub fn apply_window_theme(app: &AppHandle, theme: fotollection_core::settings::ThemePreference) {
    use fotollection_core::settings::ThemePreference;
    let native = match theme {
        ThemePreference::System => None,
        ThemePreference::Light => Some(tauri::Theme::Light),
        ThemePreference::Dark => Some(tauri::Theme::Dark),
    };
    if let Some(window) = app.get_webview_window("main") {
        // Best effort: a theme that can't be applied leaves the OS default.
        let _ = window.set_theme(native);
    }
}

#[tauri::command]
#[specta::specta]
pub async fn pick_export_folder(app: AppHandle) -> Result<Option<String>, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let picked = pick_folder(app.dialog().file().set_title("Choose where to export"));
        let Some(path) = picked else {
            return Ok(None);
        };
        let display = path.display().to_string();
        let state = app.state::<AppState>();
        // Kept in the per-machine settings, so the next launch exports there too (FR-093).
        state
            .ui
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .export_destination = Some(display.clone());
        state.save_settings();
        Ok(Some(display))
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// Opens the folder the last export wrote into, in Finder or Explorer (FR-093, the result's
/// *Open folder*). The path is the one Rust kept, never one from the webview.
#[tauri::command]
#[specta::specta]
pub fn open_export_folder(app: AppHandle, state: State<'_, AppState>) -> Result<(), IpcError> {
    use tauri_plugin_opener::OpenerExt;
    let folder = state
        .last_export
        .lock()
        .ok()
        .and_then(|last| last.clone())
        .filter(|f| f.is_dir())
        .ok_or_else(|| {
            IpcError::new(
                "export.destination_gone",
                "The export folder is no longer there",
            )
        })?;
    app.opener()
        .open_path(folder.to_string_lossy(), None::<&str>)
        .map_err(|e| IpcError::internal(e.to_string()))
}

/// The first file name an export with `naming` writes, for the export dialog's example
/// (FR-104): the library's first photo through the same code the export uses, so the example
/// is the real name; a sample photo when the library is empty. `count` is how many files the
/// export writes, for the sequence's width.
#[tauri::command]
#[specta::specta]
pub fn export_name_example(
    state: State<'_, AppState>,
    naming: fotollection_core::naming::ExportNaming,
    count: u32,
) -> Result<String, IpcError> {
    let files = fotollection_core::export::ExportFiles {
        naming: naming.sanitized(),
        ..Default::default()
    };
    let total = usize::try_from(count.max(1)).unwrap_or(usize::MAX);
    let library = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    let first = library
        .sorted_ids()
        .first()
        .and_then(|id| library.record(*id));
    let stem = match &first {
        Some(record) => fotollection_core::export::export_name(
            &files,
            &fotollection_core::naming::original_stem(record),
            record,
            0,
            total,
        ),
        None => {
            fotollection_core::naming::file_name(&files.naming, "IMG_0001", "2026-07-14", 0, total)
        }
    };
    Ok(format!("{stem}.jpg"))
}

/// Starts exporting the photos kept by `filter` to the chosen destination
/// (FR-008, FR-009, FR-011, FR-022), or only the photo `only` when it is set: the one open
/// in the preview (FR-055), or only the photos `ticked` in select mode when there are some
/// (FR-050), into one folder or a folder per day as `ui.exportFolders` says (FR-009).
/// With `separate`, each source folder goes into its own subfolder
/// of the destination (FR-056). With `sheets`, the photos go out two to a print, as the
/// Collage mode shows them (FR-035), or one to a postcard (FR-073).
/// Progress and the result arrive as `ExportProgress` / `ExportFinished` events.
#[tauri::command]
#[specta::specta]
#[allow(clippy::too_many_lines)] // the job's setup, one step after another
pub fn start_export(
    app: AppHandle,
    state: State<'_, AppState>,
    filter: CullFilter,
    only: Option<PhotoId>,
    ticked: Vec<PhotoId>,
    separate: bool,
    sheets: bool,
) -> Result<u32, IpcError> {
    check_ticked(&ticked)?;
    // Where, how and how well (FR-009, FR-092, FR-093): per-machine choices.
    let ui = state
        .ui
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .clone();
    let destination = std::path::PathBuf::from(
        ui.export_destination
            .clone()
            .ok_or_else(|| IpcError::new("export.no_destination", "Choose a destination first"))?,
    );
    // A folder kept from an earlier launch may be gone (a drive unplugged): ask again.
    if !destination.is_dir() {
        return Err(IpcError::new(
            "export.destination_gone",
            "The export folder is no longer there",
        ));
    }
    let by_day = ui.export_folders == fotollection_core::settings::ExportFolders::ByDay;
    let quality = ui.export_quality;
    // Subfolder, names, existing files, metadata, size limit (FR-009, FR-010, FR-104, FR-105).
    let files = fotollection_core::export::ExportFiles::from_ui(&ui);
    let scope = sheets.then(|| crate::collage::postcards(&state));
    let (records, pairs, groups) = {
        let library = state
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        let groups = if separate {
            folder_groups(&library)
        } else {
            HashMap::new()
        };
        let (records, pairs) = export_scope(&library, &filter, only, &ticked, scope);
        (records, pairs, groups)
    };
    if records.is_empty() || (sheets && pairs.is_empty()) {
        return Err(IpcError::new(
            "export.empty",
            "There are no photos to export",
        ));
    }
    let settings = state
        .settings
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .0
        .clone();

    let job_id = state.next_job.fetch_add(1, Ordering::Relaxed);
    let cancel = CancellationToken::new();
    state
        .jobs
        .lock()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .insert(job_id, cancel.clone());

    // Snapshot the frame state so export never holds locks the UI needs.
    let frames = state
        .frame
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .clone();

    // A panic ends the job with an error (ADR-0048): before, the dialog stayed "exporting"
    // and the leftover job held every preview pass back.
    let ended = {
        let app = app.clone();
        let destination = destination.display().to_string();
        move || {
            let state = app.state::<AppState>();
            if let Ok(mut jobs) = state.jobs.lock() {
                jobs.remove(&job_id);
            }
            let error = IpcError::new("panic", "the export stopped");
            let summary = fotollection_core::export::ExportSummary {
                exported: 0,
                failed: vec![fotollection_core::export::ExportFailure {
                    id: PhotoId(0),
                    file_name: String::new(),
                    code: error.code,
                    message: error.message,
                }],
                cancelled: false,
                destination,
                source_bytes: 0.0,
                output_bytes: 0.0,
                skipped: 0,
                over_limit: 0,
            };
            let _ = ExportFinished { job_id, summary }.emit(&app);
        }
    };
    fotollection_core::supervise::spawn(
        "export",
        move || {
            let state = app.state::<AppState>();
            let format = settings.place_format;
            let names = place_names(&state);
            let place_for = |record: &fotollection_core::library::PhotoRecord| {
                crate::state::place_for(record, &names, format)
            };
            let frame_for = |record: &fotollection_core::library::PhotoRecord| {
                frames.request(record, place_for(record).as_deref(), &settings.look)
            };
            let group_for =
                |record: &fotollection_core::library::PhotoRecord| groups.get(&record.id).cloned();
            let faces_for = |record: &fotollection_core::library::PhotoRecord| {
                state.analysis_cache.faces_for_credit(record)
            };
            let credit_on = state.print_credit_on();
            let options = ExportOptions {
                destination: &destination,
                settings: &settings,
                quality,
                // Fewer at once for very large photos, so the export keeps NFR-004.
                max_inflight: fotollection_core::export::inflight_for(records.iter()),
                place_for: &place_for,
                frame_for: &frame_for,
                group_for: &group_for,
                by_day,
                postcard_font: postcard_font_of(&frames, &settings).map(|f| f.font),
                files: &files,
                credit_for: credit_on.then_some(&faces_for as _),
            };
            let throttle = Throttle::default();
            let on_progress = |done: u32, total: u32| {
                if throttle.due(done, total) {
                    let _ = ExportProgress {
                        job_id,
                        done,
                        total,
                    }
                    .emit(&app);
                }
            };
            let summary = if sheets {
                fotollection_core::export::run_export_sheets(
                    &pairs,
                    &options,
                    state.codec.as_ref(),
                    &cancel,
                    &on_progress,
                )
            } else {
                run_export(
                    &records,
                    &options,
                    state.codec.as_ref(),
                    &cancel,
                    &on_progress,
                )
            };
            if let Ok(mut jobs) = state.jobs.lock() {
                jobs.remove(&job_id);
            }
            // Where *Open folder* goes: the subfolder when there is one (FR-093, FR-009).
            if let Ok(mut last) = state.last_export.lock() {
                *last = Some(match &files.subfolder {
                    Some(sub) => destination.join(sub),
                    None => destination.clone(),
                });
            }
            let _ = ExportFinished { job_id, summary }.emit(&app);
        },
        ended,
    );
    Ok(job_id)
}

/// The photos an export covers: only the photo `only` (the preview), else the photos ticked
/// in select mode, once each and in the order given (FR-050), else exactly the photos the
/// grid shows (FR-022). Unknown ids export nothing.
pub(crate) fn export_ids(
    only: Option<PhotoId>,
    ticked: &[PhotoId],
    shown: impl FnOnce() -> Vec<PhotoId>,
) -> Vec<PhotoId> {
    if let Some(id) = only {
        return vec![id];
    }
    if ticked.is_empty() {
        return shown();
    }
    let mut seen = HashSet::new();
    ticked
        .iter()
        .copied()
        .filter(|id| seen.insert(*id))
        .collect()
}

/// Ticks are bounded like any other selection (SECURITY.md §2).
pub(crate) fn check_ticked(ticked: &[PhotoId]) -> Result<(), IpcError> {
    if ticked.len() > MAX_EDIT_IDS {
        return Err(IpcError::new(
            "photo.invalid_selection",
            "Select between 1 and 10,000 photos",
        ));
    }
    Ok(())
}

fn export_records(
    library: &fotollection_core::library::Library,
    filter: &CullFilter,
    only: Option<PhotoId>,
    ticked: &[PhotoId],
) -> Vec<fotollection_core::library::PhotoRecord> {
    export_ids(only, ticked, || library.filtered_ids(filter))
        .into_iter()
        .filter_map(|id| library.record(id))
        .collect()
}

/// What an export covers: its photos and, with `sheets`, their collage sheets (FR-035), one
/// photo each with `Some(true)` (postcards, FR-073).
/// With ticks, only the sheets holding a ticked photo: Collage ticks whole sheets.
fn export_scope(
    library: &fotollection_core::library::Library,
    filter: &CullFilter,
    only: Option<PhotoId>,
    ticked: &[PhotoId],
    sheets: Option<bool>,
) -> (
    Vec<fotollection_core::library::PhotoRecord>,
    Vec<fotollection_core::export::SheetRecords>,
) {
    let pairs = if let Some(single) = sheets {
        let mut pairs = sheet_records(library, filter, only, single);
        if only.is_none() && !ticked.is_empty() {
            let picked: HashSet<PhotoId> = ticked.iter().copied().collect();
            pairs.retain(|(a, b)| {
                picked.contains(&a.id) || b.as_ref().is_some_and(|b| picked.contains(&b.id))
            });
        }
        pairs
    } else {
        Vec::new()
    };
    (export_records(library, filter, only, ticked), pairs)
}

/// The collage sheets of the photos `filter` keeps, in order, or only the sheet holding the
/// photo `only` (a sheet exported from its preview, FR-035, FR-055).
fn sheet_records(
    library: &fotollection_core::library::Library,
    filter: &CullFilter,
    only: Option<PhotoId>,
    single: bool,
) -> Vec<fotollection_core::export::SheetRecords> {
    crate::collage::only_sheet(crate::collage::sheet_pairs(library, filter, single), only)
        .into_iter()
        .filter_map(|pair| {
            Some((
                library.record(pair.first)?,
                pair.second.and_then(|id| library.record(id)),
            ))
        })
        .collect()
}

/// What the export will weigh, before it runs (FR-053): the originals' total and an estimate
/// from a few photos encoded in memory with the current settings. Nothing is written.
#[tauri::command]
#[specta::specta]
pub async fn estimate_export(
    app: AppHandle,
    filter: CullFilter,
    only: Option<PhotoId>,
    ticked: Vec<PhotoId>,
    sheets: bool,
    quality: Option<u8>,
) -> Result<fotollection_core::export::ExportEstimate, IpcError> {
    check_ticked(&ticked)?;
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        // The value under the export dialog's slider while it moves (FR-092), else the saved one.
        let quality = quality
            .unwrap_or_else(|| state.ui.read().map_or(EXPORT_QUALITY, |u| u.export_quality))
            .clamp(
                *fotollection_core::settings::EXPORT_QUALITY_RANGE.start(),
                *fotollection_core::settings::EXPORT_QUALITY_RANGE.end(),
            );
        let scope = sheets.then(|| crate::collage::postcards(&state));
        let (records, pairs) = {
            let library = state
                .library
                .read()
                .map_err(|e| IpcError::internal(e.to_string()))?;
            export_scope(&library, &filter, only, &ticked, scope)
        };
        let settings = state
            .settings
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .0
            .clone();
        let frames = state
            .frame
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .clone();
        let format = settings.place_format;
        let names = place_names(&state);
        let place_for = |record: &fotollection_core::library::PhotoRecord| {
            crate::state::place_for(record, &names, format)
        };
        let frame_for = |record: &fotollection_core::library::PhotoRecord| {
            frames.request(record, place_for(record).as_deref(), &settings.look)
        };
        // The size limit changes what is written (FR-105); names and folders do not.
        let files = state
            .ui
            .read()
            .map(|ui| fotollection_core::export::ExportFiles::from_ui(&ui))
            .unwrap_or_default();
        let faces_for = |record: &fotollection_core::library::PhotoRecord| {
            state.analysis_cache.faces_for_credit(record)
        };
        let options = ExportOptions {
            // Nothing is written; the folder only completes the options.
            destination: std::path::Path::new(""),
            settings: &settings,
            quality,
            max_inflight: default_inflight(),
            place_for: &place_for,
            frame_for: &frame_for,
            group_for: &|_| None,
            by_day: false,
            postcard_font: postcard_font_of(&frames, &settings).map(|f| f.font),
            files: &files,
            credit_for: state.print_credit_on().then_some(&faces_for as _),
        };
        let samples = fotollection_core::export::ESTIMATE_SAMPLES;
        Ok(if sheets {
            fotollection_core::export::estimate_sheets(
                &pairs,
                &options,
                state.codec.as_ref(),
                samples,
            )
        } else {
            fotollection_core::export::estimate_export(
                &records,
                &options,
                state.codec.as_ref(),
                samples,
            )
        })
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// The subfolder of each photo when folders are exported separately (FR-056): the source
/// folder's name, with " (2)", " (3)"… when two folders share a name.
fn folder_groups(library: &fotollection_core::library::Library) -> HashMap<PhotoId, String> {
    let mut names: Vec<String> = Vec::new();
    let mut by_folder = HashMap::new();
    for folder in library.folder_summaries() {
        let mut name = folder.name.clone();
        let mut n = 1;
        while names.contains(&name) {
            n += 1;
            name = format!("{} ({n})", folder.name);
        }
        names.push(name.clone());
        by_folder.insert(folder.id, name);
    }
    library
        .sorted_ids()
        .into_iter()
        .filter_map(|id| Some((id, by_folder.get(&library.folder_of(id)?)?.clone())))
        .collect()
}

#[tauri::command]
#[specta::specta]
pub fn cancel_job(state: State<'_, AppState>, job_id: u32) -> Result<(), IpcError> {
    if let Some(token) = state
        .jobs
        .lock()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .get(&job_id)
    {
        token.cancel();
    }
    Ok(())
}

/// Bytes for `fotothumb://localhost/thumb/{id}`: cached T1, else T0, else a fresh T1.
pub fn thumbnail_bytes(state: &AppState, id: PhotoId) -> Option<Vec<u8>> {
    let record = state.library.read().ok()?.record(id)?;
    if let Some(bytes) = state.thumbs.cached_t1(&record) {
        return Some(bytes);
    }
    if record.flags & flags::HAS_EMBEDDED_THUMB != 0
        && let Some(bytes) = thumbs::t0(&record, state.codec.as_ref())
    {
        return Some(bytes);
    }
    state.thumbs.make_t1(&record, state.codec.as_ref()).ok()
}

/// What a preview of `id` is rendered from: the photo, the settings, its place and frame.
fn preview_inputs(
    state: &AppState,
    id: PhotoId,
) -> Result<
    (
        PhotoRecord,
        RenderSettings,
        Option<String>,
        Option<FrameRequest>,
    ),
    IpcError,
> {
    let record = state
        .library
        .read()
        .ok()
        .and_then(|l| l.record(id))
        .ok_or_else(|| IpcError::new("photo.unknown", "unknown photo"))?;
    let settings = state
        .settings
        .read()
        .map_err(crate::document::poisoned)?
        .0
        .clone();
    let place = crate::state::place_for(&record, &place_names(state), settings.place_format);
    let frame = {
        let f = state.frame.read().map_err(crate::document::poisoned)?;
        f.request(&record, place.as_deref(), &settings.look)
    };
    Ok((record, settings, place, frame))
}

/// Bytes for `fotothumb://localhost/preview/{id}`, rendered with the current settings.
/// The preview's mask for the webview's look while dragging (ADR-0039): where the photo is.
pub fn preview_mask_bytes(state: &AppState, id: PhotoId) -> Result<Vec<u8>, IpcError> {
    let (record, settings, place, frame) = preview_inputs(state, id)?;
    state
        .previews
        .render_mask_png(
            &record,
            &settings,
            frame.as_ref(),
            place.as_deref(),
            state.codec.as_ref(),
        )
        .map_err(|e| shown_error(&e, &record))
}

/// The look's grain and vignette for the webview's shader (FR-079, session 13): an RGB PNG
/// of the preview's canvas, one neutral pixel when the look has none.
pub fn preview_effects_bytes(state: &AppState, id: PhotoId) -> Result<Vec<u8>, IpcError> {
    let (record, settings, place, frame) = preview_inputs(state, id)?;
    state
        .previews
        .render_effects_png(
            &record,
            &settings,
            frame.as_ref(),
            place.as_deref(),
            state.codec.as_ref(),
        )
        .map_err(|e| shown_error(&e, &record))
}

/// The photo's colour look as the webview's shader reads it (ADR-0039); empty when its look
/// changes nothing.
pub fn look_table_bytes(state: &AppState, id: PhotoId) -> Result<Vec<u8>, IpcError> {
    let (record, settings, _, _) = preview_inputs(state, id)?;
    Ok(
        fotollection_core::preview::PreviewCache::look_table(&record, &settings)
            .unwrap_or_default(),
    )
}

/// What a preview leaves out of the photo's look.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PreviewPart {
    /// Everything, as it prints.
    All,
    /// No look at all, for *Before / After* (FR-079).
    Plain,
    /// What the look's table does, kept out for the webview to draw while a slider is
    /// dragged (ADR-0039); a RAW keeps its sliders made in linear light (FR-088).
    Base,
    /// As it prints, with the photo's clipped pixels marked (FR-098, `J`).
    Clipping,
}

/// The preview JPEG, with the part of its look `part` asks for.
pub fn preview_bytes(
    state: &AppState,
    id: PhotoId,
    part: PreviewPart,
) -> Result<Vec<u8>, IpcError> {
    let (mut record, mut settings, place, frame) = preview_inputs(state, id)?;
    if part == PreviewPart::Clipping {
        return state
            .previews
            .render_clipping_jpeg(
                &record,
                &settings,
                frame.as_ref(),
                place.as_deref(),
                state.codec.as_ref(),
            )
            .map_err(|e| shown_error(&e, &record));
    }
    match part {
        PreviewPart::All | PreviewPart::Clipping => {}
        PreviewPart::Plain => without_look(&mut record, &mut settings),
        PreviewPart::Base => {
            let look = record.edits.look.as_ref().unwrap_or(&settings.look);
            let mut base = if fotollection_core::raw::is_raw_name(&record.file_name) {
                look.raw_only()
            } else {
                LookSettings {
                    amount: look.amount,
                    ..LookSettings::default()
                }
            };
            // The dehaze is drawn before the table, so the shader's base has it (FR-115).
            base.adjust.dehaze = look.adjust.dehaze;
            record.edits.look = Some(base);
        }
    }
    state
        .previews
        .render_jpeg(
            &record,
            &settings,
            frame.as_ref(),
            place.as_deref(),
            state.codec.as_ref(),
        )
        .map_err(|e| shown_error(&e, &record))
}

/// The develop view's histogram (FR-098): levels 0–255 of red, green, blue and light, each
/// scaled so the fullest level of the four is 1000, and the blown and blocked pixels in per
/// mille. Small (2 KB) and from the preview's own photo and look.
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct HistogramView {
    pub r: Vec<u16>,
    pub g: Vec<u16>,
    pub b: Vec<u16>,
    pub l: Vec<u16>,
    pub high_permille: u16,
    pub low_permille: u16,
}

impl HistogramView {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)] // 0–1000 by construction
    fn from(h: &fotollection_core::histogram::Histogram) -> Self {
        let peak = [&h.r, &h.g, &h.b, &h.l]
            .iter()
            .flat_map(|c| c.iter())
            .copied()
            .max()
            .unwrap_or(0)
            .max(1);
        let scale = |c: &[u32]| {
            c.iter()
                .map(|&n| (u64::from(n) * 1000 / u64::from(peak)) as u16)
                .collect()
        };
        let per_mille = |n: u32| (u64::from(n) * 1000 / u64::from(h.samples.max(1))) as u16;
        Self {
            r: scale(&h.r),
            g: scale(&h.g),
            b: scale(&h.b),
            l: scale(&h.l),
            high_permille: per_mille(h.high),
            low_permille: per_mille(h.low),
        }
    }
}

/// The histogram of the photo's preview as it is now (FR-098), off the main thread: the first
/// time it may decode the photo, then it reuses the preview's resized photo (≤ 3 ms).
#[tauri::command]
#[specta::specta]
pub async fn photo_histogram(app: AppHandle, id: PhotoId) -> Result<HistogramView, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let (record, settings, place, frame) = preview_inputs(&state, id)?;
        state
            .previews
            .histogram(
                &record,
                &settings,
                frame.as_ref(),
                place.as_deref(),
                state.codec.as_ref(),
            )
            .map(|h| HistogramView::from(&h))
            .map_err(|e| shown_error(&e, &record))
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// A picker's point (FR-098, `W`): fractions of the preview, each within 0–1.
pub(crate) fn check_pick_point(fx: f32, fy: f32) -> Result<(), IpcError> {
    if fx.is_finite() && fy.is_finite() && (0.0..=1.0).contains(&fx) && (0.0..=1.0).contains(&fy) {
        Ok(())
    } else {
        Err(not_on_photo())
    }
}

/// `ERR-IPC-0026`: the picker was clicked off the photo itself.
pub(crate) fn not_on_photo() -> IpcError {
    IpcError::new("photo.not_on_photo", "Click on the photo itself")
}

/// Sets `record`'s warmth and tint from `sample`, its colour before the look, so that colour
/// turns neutral (FR-098, `W`), as one undo step; the rest of its look stays. A RAW is sampled
/// with the warmth and tint it was developed with (FR-088): the correction adds to them. A
/// JPEG is sampled before its look: the correction is all.
pub(crate) fn set_white_balance_from(
    app: &AppHandle,
    state: &AppState,
    record: &PhotoRecord,
    settings: &RenderSettings,
    sample: [f32; 3],
) -> Result<HistoryState, IpcError> {
    let mut look = record
        .edits
        .look
        .clone()
        .unwrap_or_else(|| settings.look.clone());
    let (dw, dt) = fotollection_core::looks::white_balance_from(sample);
    let raw = fotollection_core::raw::is_raw_name(&record.file_name);
    let (bw, bt) = if raw {
        (f32::from(look.adjust.warmth), f32::from(look.adjust.tint))
    } else {
        (0.0, 0.0)
    };
    let k = f32::from(look.amount.max(1)) / 100.0;
    #[allow(clippy::cast_possible_truncation)] // clamped to the sliders' ±100
    let step = |base: f32, delta: f32| (base + delta / k).round().clamp(-100.0, 100.0) as i8;
    (look.adjust.warmth, look.adjust.tint) = (step(bw, dw), step(bt, dt));
    let look = look.sanitized();
    edit_photos(app, state, &[record.id], |_, e| e.look = Some(look.clone()))
}

/// Sets the photo's warmth and tint so the spot clicked at (`fx`, `fy`) of its preview turns
/// neutral grey (FR-098, `W`), as one undo step; the rest of its look stays. A point on the
/// border, the frame, the stamp or outside the photo is `ERR-IPC-0026`.
#[tauri::command]
#[specta::specta]
pub async fn pick_white_balance(
    app: AppHandle,
    id: PhotoId,
    fx: f32,
    fy: f32,
) -> Result<HistoryState, IpcError> {
    check_pick_point(fx, fy)?;
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let (record, settings, place, frame) = preview_inputs(&state, id)?;
        let sample = state
            .previews
            .neutral_sample(
                &record,
                &settings,
                frame.as_ref(),
                place.as_deref(),
                (fx, fy),
                state.codec.as_ref(),
            )
            .map_err(|e| shown_error(&e, &record))?
            .ok_or_else(not_on_photo)?;
        set_white_balance_from(&app, &state, &record, &settings, sample)
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// The user's font for postcard text (FR-073, FR-042), when the postcard is on and one is
/// chosen and loaded.
pub fn postcard_font_of(
    frames: &crate::state::FrameState,
    settings: &fotollection_core::settings::RenderSettings,
) -> Option<fotollection_core::fonts::LoadedFont> {
    let postcard = &settings.collage.postcard;
    frames.font(postcard.enabled.then_some(postcard.font).flatten())
}

/// A photo that could not be shown, with the code of why (ERR-IMG-0006 for a file cut
/// short), written to the error log with what the file is (FR-071): the UI shows it instead
/// of waiting (FR-069).
pub fn shown_error(
    e: &fotollection_core::thumbs::ThumbError,
    record: &fotollection_core::library::PhotoRecord,
) -> IpcError {
    IpcError::for_photo(e.code(), e.to_string(), &record.facts)
}

/// The photo with no colour look, its own or the settings': *Before* (FR-079, FR-096).
fn without_look(
    record: &mut fotollection_core::library::PhotoRecord,
    settings: &mut fotollection_core::settings::RenderSettings,
) {
    record.edits.look = None;
    settings.look = LookSettings::default();
}

/// One full-resolution region of the preview, for zoom (FR-057); `plain` without the colour
/// look, for the *Before* side of a compare view (FR-096).
pub fn region_bytes(
    state: &AppState,
    id: PhotoId,
    region: fotollection_core::preview::Region,
    plain: bool,
) -> Result<Vec<u8>, IpcError> {
    let (mut record, mut settings, place, frame) = preview_inputs(state, id)?;
    if plain {
        without_look(&mut record, &mut settings);
    }
    state
        .previews
        .render_region_jpeg(
            &record,
            &settings,
            frame.as_ref(),
            place.as_deref(),
            region,
            state.codec.as_ref(),
        )
        .map_err(|e| shown_error(&e, &record))
}

/// Everything the preview inspector shows about one photo.
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PhotoDetails {
    pub id: PhotoId,
    pub file_name: String,
    pub folder_path: String,
    /// File size in bytes (as f64: TypeScript has no u64).
    pub file_bytes: f64,
    /// Upright pixel size (after EXIF orientation).
    pub width: u32,
    pub height: u32,
    /// Capture time, `YYYY-MM-DDTHH:MM:SS`, corrected by the camera's clock offset (FR-030).
    pub capture: String,
    /// The time the camera wrote, before its clock offset (FR-030).
    pub camera_time: String,
    /// The camera body, for its clock (FR-030); `None` when the photo names no camera.
    pub clock_id: Option<u16>,
    /// `true` when no EXIF date exists and the file time is used.
    pub date_from_file: bool,
    /// The date was set by hand (FR-032).
    pub date_manual: bool,
    pub orientation: u8,
    pub gps: Option<GpsPoint>,
    /// The place printed on the photo and where it comes from (FR-005, FR-031, FR-032).
    pub place: Option<fotollection_core::places::EffectivePlace>,
    /// Effective DPI of the crop at the current print size (FR-026).
    pub print_dpi: u32,
    pub print_quality: DpiBand,
    /// Camera profile row for this photo's camera (FR-040), if it has EXIF make/model.
    pub camera_id: Option<u32>,
    pub lens: Option<String>,
    pub focal_mm: Option<f32>,
    pub f_number: Option<f32>,
    pub exposure_s: Option<f32>,
    pub iso: Option<u32>,
    /// What the file is (FR-071): subsampling, colour space, sensor, decoder.
    pub facts: fotollection_core::facts::ImageFacts,
    /// The camera, lens and exposure as the info frame names them, with the camera
    /// profile's overrides (FR-040), for the preview's summary (FR-078).
    pub camera_name: Option<String>,
    pub lens_name: Option<String>,
    /// Focal length, aperture, shutter and ISO, as printed: `15mm`, `F2.8`, `1/60s`, `ISO800`.
    pub exposure: Vec<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Type)]
pub struct GpsPoint {
    pub lat: f32,
    pub lon: f32,
}

/// The photo's pixel size as shown, after EXIF orientation and the user's quarter turns.
pub(crate) fn upright_size(
    state: &AppState,
    record: &fotollection_core::library::PhotoRecord,
) -> Result<(u32, u32), IpcError> {
    use std::io::Read;
    let unreadable = |e: std::io::Error| IpcError::new("import.unreadable", e.to_string());
    // A JPEG's, PNG's or HEIC's size is in its first megabyte: reading only that turned Auto
    // turn on a trip's 422 photos from 3.7 s into 0.4 s (2026-11-05). A RAW's directories
    // can lie anywhere, so it is read whole, as is any file whose head does not tell.
    let mut head = Vec::new();
    std::fs::File::open(&record.path)
        .and_then(|f| f.take(SIZE_HEAD).read_to_end(&mut head))
        .map_err(unreadable)?;
    let whole = head.len() < usize::try_from(SIZE_HEAD).unwrap_or(usize::MAX);
    if !whole
        && fotollection_core::raw::kind(&head).is_none()
        && let Ok(size) = upright_size_of(state, record, &head)
    {
        return Ok(size);
    }
    if whole {
        return upright_size_of(state, record, &head);
    }
    let bytes = std::fs::read(&record.path).map_err(unreadable)?;
    upright_size_of(state, record, &bytes)
}

/// How much of a file [`upright_size`] reads first.
const SIZE_HEAD: u64 = 1 << 20;

/// [`upright_size`] of a file already read.
fn upright_size_of(
    state: &AppState,
    record: &fotollection_core::library::PhotoRecord,
    bytes: &[u8],
) -> Result<(u32, u32), IpcError> {
    let (w, h) = image_dimensions(state.codec.as_ref(), bytes)
        .map_err(|e| IpcError::new(e.code(), e.to_string()))?;
    Ok(if record.display_orientation() >= 5 {
        (h, w)
    } else {
        (w, h)
    })
}

/// How large a photo prints well, with a sharp / acceptable / pixelated verdict for every
/// built-in and custom print size (FR-026).
#[tauri::command]
#[specta::specta]
pub async fn print_advice(app: AppHandle, id: PhotoId) -> Result<PrintAdvice, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let record = state
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .record(id)
            .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))?;
        let (width, height) = upright_size(&state, &record)?;
        let (custom, border) = {
            let guard = state
                .settings
                .read()
                .map_err(|e| IpcError::internal(e.to_string()))?;
            (guard.0.custom_sizes.clone(), guard.0.border)
        };
        // With the 3 mm border, each size's photo is the size less the border (FR-067).
        let area = |size| fotollection_core::plan::print_photo_area(size, border);
        let sizes = PrintSize::ALL
            .iter()
            .map(|s| (s.id, area(*s)))
            .chain(custom.iter().map(|c| {
                (
                    c.id.as_str(),
                    area(PrintSize::custom(c.short_mm, c.long_mm)),
                )
            }));
        Ok(print_advice::advise(
            width,
            height,
            record.edits.print_turned,
            sizes,
        ))
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}
/// Details for the preview inspector (FR-002, FR-007, FR-026). Reads only the JPEG header.
#[tauri::command]
#[specta::specta]
pub async fn photo_details(app: AppHandle, id: PhotoId) -> Result<PhotoDetails, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let record = state
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .record(id)
            .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))?;
        let bytes = std::fs::read(&record.path)
            .map_err(|e| IpcError::new("import.unreadable", e.to_string()))?;
        let (width, height) = upright_size_of(&state, &record, &bytes)?;
        let facts = full_facts(&state, id, record.facts, &bytes);
        let (print, border) = {
            let guard = state
                .settings
                .read()
                .map_err(|e| IpcError::internal(e.to_string()))?;
            (
                guard
                    .0
                    .print_for(width, height)
                    .unwrap_or(PrintSize::ALL[1]),
                guard.0.border,
            )
        };
        let (print_dpi, print_quality) = fotollection_core::plan::effective_dpi_turned(
            width,
            height,
            fotollection_core::plan::print_photo_area(print, border),
            record.edits.print_turned,
        );
        let shot = record.shot.clone();
        let profile = state.frame.read().ok().and_then(|f| {
            f.profile_for(shot.make.as_deref(), shot.model.as_deref())
                .cloned()
        });
        let camera_id = profile.as_ref().map(|p| p.id);
        let summary = fotollection_core::frame::shot_summary(&shot, profile.as_ref());
        let clock_id = state.library.read().ok().and_then(|l| l.clock_of(id));
        Ok(PhotoDetails {
            id,
            file_name: record.file_name.clone(),
            folder_path: record
                .path
                .parent()
                .map(|p| p.display().to_string())
                .unwrap_or_default(),
            #[allow(clippy::cast_precision_loss)] // exact below 2^53 bytes
            file_bytes: record.size as f64,
            width,
            height,
            capture: record.capture.format("%Y-%m-%dT%H:%M:%S").to_string(),
            camera_time: record.camera_time.format("%Y-%m-%dT%H:%M:%S").to_string(),
            clock_id,
            date_from_file: record.flags & flags::DATE_FROM_FILE != 0,
            date_manual: record.edits.date.is_some(),
            orientation: record.orientation,
            gps: record.gps.map(|(lat, lon)| GpsPoint { lat, lon }),
            place: fotollection_core::places::effective(
                &record,
                &place_names(&state),
                state
                    .settings
                    .read()
                    .map_err(|e| IpcError::internal(e.to_string()))?
                    .0
                    .place_format,
            ),
            print_dpi,
            print_quality,
            camera_id,
            lens: shot.lens,
            focal_mm: shot.focal_mm,
            f_number: shot.f_number,
            exposure_s: shot.exposure_s,
            iso: shot.iso,
            facts,
            exposure: summary.exposure(),
            camera_name: summary.camera,
            lens_name: summary.lens,
        })
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// A photo's facts once its whole file is read (FR-071): a RAW's sensor is known only to
/// rawler, which needs the whole file, and a DNG may keep its directories past the head read
/// at import. Kept in the library, so it is read once.
fn full_facts(
    state: &AppState,
    id: PhotoId,
    facts: fotollection_core::facts::ImageFacts,
    bytes: &[u8],
) -> fotollection_core::facts::ImageFacts {
    let Some(kind) = fotollection_core::raw::kind(bytes) else {
        return facts;
    };
    if facts.sensor.is_some() {
        return facts;
    }
    let Some(full) = fotollection_core::facts::of_raw(bytes, kind) else {
        return facts;
    };
    if let Ok(mut library) = state.library.write() {
        library.set_facts(id, full);
    }
    full
}

/// A camera profile plus the defaults the UI shows as placeholders.
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct CameraProfileView {
    pub profile: CameraProfile,
    pub default_display_name: Option<String>,
    pub default_brand: Option<String>,
    pub has_logo_image: bool,
    /// A logo is bundled for this camera's brand (ADR-0020).
    pub has_brand_logo: bool,
}

#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct FrameConfig {
    pub settings: FrameSettings,
    pub cameras: Vec<CameraProfileView>,
    pub revision: u32,
}

fn frame_config(state: &AppState) -> Result<FrameConfig, IpcError> {
    let frame = state
        .frame
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    let revision = state.settings.read().map_or(0, |s| s.1);
    Ok(FrameConfig {
        settings: frame.settings.clone(),
        cameras: frame
            .cameras
            .iter()
            .map(|p| CameraProfileView {
                default_display_name: p.default_display_name(),
                default_brand: p.default_brand(),
                has_logo_image: frame.logos.contains_key(&p.id),
                has_brand_logo: p.brand().is_some(),
                profile: p.clone(),
            })
            .collect(),
        revision,
    })
}

/// Info-frame settings and camera profiles (FR-040).
#[tauri::command]
#[specta::specta]
pub fn get_frame_config(state: State<'_, AppState>) -> Result<FrameConfig, IpcError> {
    frame_config(&state)
}

#[tauri::command]
#[specta::specta]
pub fn set_frame_settings(
    state: State<'_, AppState>,
    mut settings: FrameSettings,
) -> Result<FrameConfig, IpcError> {
    // The webview's number is clamped here, so the stored value is always usable (FR-040).
    settings.logo_scale = fotollection_core::frame::sanitize_logo_scale(settings.logo_scale);
    let mut frame = state
        .frame
        .write()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    // A font that is not in the table falls back to the built-in one, as on load (N7).
    if settings
        .font
        .is_some_and(|id| !frame.fonts.iter().any(|f| f.id == id))
    {
        settings.font = None;
    }
    frame.settings = settings;
    drop(frame);
    state.bump_revision();
    state.persist();
    frame_config(&state)
}

/// Updates the editable fields of one camera profile. Make/model (its identity) and the
/// logo kind are kept from the stored row; logos change only through the logo commands.
#[tauri::command]
#[specta::specta]
pub fn set_camera_profile(
    state: State<'_, AppState>,
    profile: CameraProfile,
) -> Result<FrameConfig, IpcError> {
    {
        let mut frame = state
            .frame
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        let has_logo = frame.logos.contains_key(&profile.id);
        let row = frame
            .cameras
            .iter_mut()
            .find(|c| c.id == profile.id)
            .ok_or_else(|| IpcError::new("camera.unknown", "Unknown camera"))?;
        let logo = match profile.logo {
            LogoKind::Image if !has_logo => row.logo,
            other => other,
        };
        *row = CameraProfile {
            id: row.id,
            make: row.make.clone(),
            model: row.model.clone(),
            logo,
            ..profile
        }
        .sanitized();
    }
    state.bump_revision();
    state.persist();
    frame_config(&state)
}

/// Picks a PNG logo with a Rust-side dialog, validates it, and copies it into the app's
/// config folder (ADR-0014, SECURITY.md §3). `None` if the user cancelled.
#[tauri::command]
#[specta::specta]
pub async fn pick_camera_logo(
    app: AppHandle,
    camera_id: u32,
) -> Result<Option<FrameConfig>, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let picked = app
            .dialog()
            .file()
            .set_title("Choose a logo (PNG)")
            .add_filter("PNG image", &["png"])
            .blocking_pick_file();
        let Some(path) = picked.and_then(|p| p.into_path().ok()) else {
            return Ok(None);
        };
        let size = std::fs::metadata(&path)
            .map_err(|e| IpcError::new("logo.unreadable", e.to_string()))?
            .len();
        if size > logo::MAX_LOGO_BYTES as u64 {
            return Err(IpcError::new(
                "logo.too_large",
                "The logo file is larger than 2 MB",
            ));
        }
        let bytes =
            std::fs::read(&path).map_err(|e| IpcError::new("logo.unreadable", e.to_string()))?;
        let image = logo::decode_png(&bytes).map_err(|e| IpcError::new(e.code(), e.to_string()))?;
        std::fs::create_dir_all(&state.logo_dir)
            .map_err(|e| IpcError::new("logo.write_failed", e.to_string()))?;
        fotollection_core::atomic::write_durable(
            &state.logo_dir.join(format!("{camera_id}.png")),
            &bytes,
        )
        .map_err(|e| IpcError::new("logo.write_failed", e.to_string()))?;
        {
            let mut frame = state
                .frame
                .write()
                .map_err(|e| IpcError::internal(e.to_string()))?;
            let row = frame
                .cameras
                .iter_mut()
                .find(|c| c.id == camera_id)
                .ok_or_else(|| IpcError::new("camera.unknown", "Unknown camera"))?;
            row.logo = LogoKind::Image;
            frame.logos.insert(camera_id, std::sync::Arc::new(image));
        }
        state.bump_revision();
        state.persist();
        frame_config(&state).map(Some)
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

#[tauri::command]
#[specta::specta]
pub fn clear_camera_logo(
    state: State<'_, AppState>,
    camera_id: u32,
) -> Result<FrameConfig, IpcError> {
    {
        let mut frame = state
            .frame
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        frame.logos.remove(&camera_id);
        if let Some(row) = frame.cameras.iter_mut().find(|c| c.id == camera_id)
            && row.logo == LogoKind::Image
        {
            // Back to the bundled brand logo when there is one, else the typeset name.
            row.logo = if row.brand().is_some() {
                LogoKind::Brand
            } else {
                LogoKind::Text
            };
        }
    }
    let _ = std::fs::remove_file(state.logo_dir.join(format!("{camera_id}.png")));
    state.bump_revision();
    state.persist();
    frame_config(&state)
}

/// The camera bodies with photos in `folders` (all when empty) and their clocks (FR-030): the
/// right column is the folders shown's (owner, 2026-11-19).
#[tauri::command]
#[specta::specta]
pub fn list_cameras(
    state: State<'_, AppState>,
    folders: Vec<u16>,
) -> Result<Vec<CameraClock>, IpcError> {
    Ok(state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .clocks_in(&folders))
}

fn clock_error(e: ClockError) -> IpcError {
    match e {
        ClockError::UnknownCamera => IpcError::new("camera.unknown", "Unknown camera"),
        ClockError::OffsetTooLarge => IpcError::new(
            "camera.offset_too_large",
            "A camera clock is corrected by at most a month",
        ),
        ClockError::BadTimeZone => IpcError::new(
            "camera.bad_time_zone",
            "The time zone is outside UTC−14…+14",
        ),
    }
}

/// Corrects one camera body's clock (FR-030): every photo it took moves by `offset_s`, and
/// the grid, groups and stamps follow. The time zone is optional (for GPX tracks, FR-031).
#[tauri::command]
#[specta::specta]
pub fn set_camera_clock(
    app: AppHandle,
    state: State<'_, AppState>,
    id: u16,
    offset_s: f64,
    tz_minutes: Option<i16>,
) -> Result<Vec<CameraClock>, IpcError> {
    if !offset_s.is_finite() || offset_s.fract() != 0.0 {
        return Err(clock_error(ClockError::OffsetTooLarge));
    }
    #[allow(clippy::cast_possible_truncation)] // checked finite and whole; range below
    let offset = offset_s.clamp(-1e12, 1e12) as i64;
    let clocks = {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        library
            .set_clock(id, offset, tz_minutes)
            .map_err(clock_error)?;
        library.clocks()
    };
    changed(&app, &state);
    Ok(clocks)
}

/// The clock offset that makes `photo` (from the camera to correct) show the same time as
/// `reference` (a photo of the same moment from another device, usually a phone), FR-030.
#[tauri::command]
#[specta::specta]
pub fn clock_offset_between(
    state: State<'_, AppState>,
    photo: PhotoId,
    reference: PhotoId,
) -> Result<f64, IpcError> {
    let library = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    let unknown = || IpcError::new("photo.unknown", "Unknown photo");
    let (a, b) = (
        library.record(photo).ok_or_else(unknown)?,
        library.record(reference).ok_or_else(unknown)?,
    );
    if library.clock_of(photo).is_none() || library.clock_of(photo) == library.clock_of(reference) {
        return Err(IpcError::new(
            "camera.same_clock",
            "Pick a photo from another camera or phone",
        ));
    }
    let offset = (b.capture - a.camera_time).num_seconds();
    if offset.abs() > fotollection_core::library::MAX_CLOCK_OFFSET_S {
        return Err(clock_error(ClockError::OffsetTooLarge));
    }
    #[allow(clippy::cast_precision_loss)] // at most a month of seconds
    Ok(offset as f64)
}

/// Photos from other devices closest in time to `photo`, to pick the same moment from
/// (FR-030); at most `limit` (≤ 24), within a day either way.
#[tauri::command]
#[specta::specta]
pub fn clock_match_candidates(
    state: State<'_, AppState>,
    photo: PhotoId,
    limit: u32,
) -> Result<Vec<PhotoSummary>, IpcError> {
    let library = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    let record = library
        .record(photo)
        .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))?;
    let clock = library.clock_of(photo);
    let mut near: Vec<(i64, PhotoId)> = library
        .sorted_ids()
        .into_iter()
        .filter(|&id| library.clock_of(id).is_some() && library.clock_of(id) != clock)
        .filter_map(|id| {
            let other = library.record(id)?;
            let gap = (other.capture - record.capture).num_seconds().abs();
            (gap <= 24 * 3600).then_some((gap, id))
        })
        .collect();
    near.sort_unstable();
    Ok(near
        .into_iter()
        .take(limit.min(24) as usize)
        .filter_map(|(_, id)| library.summary(id))
        .collect())
}

/// Bumps the revision, marks the project dirty, and tells the UI (one place for all edits).
/// Previews refresh while the document stays as it was: a setting of this machine changed
/// what prints (FR-121).
fn refresh_previews(app: &AppHandle, state: &AppState) {
    let revision = state.bump_revision();
    let (can_undo, can_redo) = state
        .history
        .lock()
        .map_or((false, false), |h| (h.can_undo(), h.can_redo()));
    let _ = RevisionChanged {
        revision,
        can_undo,
        can_redo,
    }
    .emit(app);
}

pub fn changed(app: &AppHandle, state: &AppState) -> HistoryState {
    let revision = state.bump_revision();
    state.project_dirty.store(true, Ordering::Relaxed);
    state.mark_edited();
    crate::document::emit(app);
    let (can_undo, can_redo) = state
        .history
        .lock()
        .map_or((false, false), |h| (h.can_undo(), h.can_redo()));
    let _ = RevisionChanged {
        revision,
        can_undo,
        can_redo,
    }
    .emit(app);
    // Ratings and flags are part of the photo list, so undo/redo must refresh it too.
    let count = state
        .library
        .read()
        .map_or(0, |l| u32::try_from(l.len()).unwrap_or(u32::MAX));
    let _ = LibraryChanged { count }.emit(app);
    HistoryState {
        revision,
        can_undo,
        can_redo,
    }
}

#[derive(Debug, Clone, Copy, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct HistoryState {
    pub revision: u32,
    pub can_undo: bool,
    pub can_redo: bool,
}

/// The whole print in centimetres, as displayed (width × height): the print size in the
/// photo's orientation, or for Original with the 3 mm border, the canvas measured from its
/// 10 cm short edge, as the border makes it longer (FR-045, FR-067).
#[allow(clippy::cast_precision_loss)]
fn canvas_cm(print: PrintSize, p: &fotollection_core::plan::RenderPlan) -> (f32, f32) {
    let (long_cm, short_cm) = (print.long_mm as f32 / 10.0, print.short_mm as f32 / 10.0);
    let (canvas_w, canvas_h) = p.output_size();
    if print.is_original() && p.mat.is_some() {
        let cm = short_cm / canvas_w.min(canvas_h).max(1) as f32;
        (canvas_w as f32 * cm, canvas_h as f32 * cm)
    } else if canvas_w >= canvas_h {
        // The canvas's own orientation: the photo's, or turned (FR-120).
        (long_cm, short_cm)
    } else {
        (short_cm, long_cm)
    }
}

/// What the crop editor needs (FR-006): the upright photo size, the target box the crop
/// must fill, its printed size in cm, and the current crop.
// Independent facts the editor reads, as the IPC sends them; not a state machine.
#[allow(clippy::struct_excessive_bools)]
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct CropGeometry {
    pub width: u32,
    pub height: u32,
    /// The crop must have the ratio `target_width : target_height`.
    pub target_width: u32,
    pub target_height: u32,
    /// Printed size of the cropped area, as displayed (width × height).
    pub print_width_cm: f32,
    pub print_height_cm: f32,
    pub crop: Option<CropFrame>,
    /// Straightening in degrees, ±15 (FR-006); the crop is in the straightened frame.
    pub straighten: f32,
    /// The frame's Fit mode shows the whole photo, so cropping is off.
    pub crop_disabled: bool,
    /// Size of the whole print, as displayed: the print size, or larger in the frame's Fit
    /// mode, which adds a border and the bar around the full-size photo (FR-040).
    pub output_width_cm: f32,
    pub output_height_cm: f32,
    /// The print is larger than the chosen size: Fit whole photo without the 3 mm border
    /// (FR-040, FR-067).
    pub print_grows: bool,
    /// Display unit of the selected size (inches for custom sizes entered in inches).
    pub unit: fotollection_core::settings::LengthUnit,
    /// The print lies flat as planned, the photo's own way or turned (FR-120).
    pub print_landscape: bool,
    /// The print size can be laid the other way: not square, not Original, not Fit (FR-120).
    pub can_turn: bool,
}

#[tauri::command]
#[specta::specta]
pub async fn get_crop_geometry(
    app: AppHandle,
    id: PhotoId,
    sheet: Option<crate::collage::SheetPair>,
) -> Result<CropGeometry, IpcError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let record = state
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .record(id)
            .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))?;
        let bytes = std::fs::read(&record.path)
            .map_err(|e| IpcError::new("import.unreadable", e.to_string()))?;
        let (w, h) = image_dimensions(state.codec.as_ref(), &bytes)
            .map_err(|e| IpcError::new(e.code(), e.to_string()))?;
        let (width, height) = if record.display_orientation() >= 5 {
            (h, w)
        } else {
            (w, h)
        };
        let settings = state
            .settings
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .0
            .clone();
        // A photo of a collage sheet is cropped to its photo area, turned as it sits there
        // (FR-035).
        if let Some(sheet) = sheet {
            let size = if record.edits.sheet_turns() % 2 == 1 {
                (height, width)
            } else {
                (width, height)
            };
            return crate::collage::cell_geometry(&state, &record, size, sheet, &settings);
        }
        let print = settings
            .print_for(width, height)
            .unwrap_or(PrintSize::ALL[1]);
        let place = crate::state::place_for(&record, &place_names(&state), settings.place_format);
        let frame = state
            .frame
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .request(&record, place.as_deref(), &settings.look);
        let p = plan(&PlanInput {
            width,
            height,
            capture: None,
            settings: &settings,
            print,
            max_long_edge: None,
            frame: frame.as_ref(),
            crop: None,
            place: None,
            straighten: 0.0,
            ratio: None,
            credit: None,
            turned: record.edits.print_turned,
        });
        let (canvas_w, canvas_h) = p.output_size();
        let (canvas_width_cm, canvas_height_cm) = canvas_cm(print, &p);
        #[allow(clippy::cast_precision_loss)]
        let (print_width_cm, print_height_cm) = (
            canvas_width_cm * p.out_width as f32 / canvas_w.max(1) as f32,
            canvas_height_cm * p.out_height as f32 / canvas_h.max(1) as f32,
        );
        let crop_disabled = frame
            .as_ref()
            .is_some_and(|f| f.settings.fit == fotollection_core::frame::FrameFit::Fit);
        // The print box spans the canvas (Crop, or Fit with the 3 mm border) or, in Fit, the
        // photo inside its own border.
        let print_grows = crop_disabled && !settings.border;
        let box_px = match p.frame.as_ref() {
            Some(f) if print_grows => f.layout.photo.width,
            _ => canvas_w,
        };
        #[allow(clippy::cast_precision_loss)]
        let cm_per_px = canvas_width_cm / box_px.max(1) as f32;
        #[allow(clippy::cast_precision_loss)]
        let (output_width_cm, output_height_cm) =
            (canvas_w as f32 * cm_per_px, canvas_h as f32 * cm_per_px);
        Ok(CropGeometry {
            width,
            height,
            target_width: p.out_width,
            target_height: p.out_height,
            print_width_cm,
            print_height_cm,
            crop: record.edits.crop,
            straighten: record.edits.straighten,
            crop_disabled,
            output_width_cm,
            output_height_cm,
            print_grows,
            unit: settings.unit(),
            print_landscape: canvas_w >= canvas_h,
            can_turn: fotollection_core::plan::can_turn(
                print,
                frame.as_ref().map(|f| f.settings.fit),
            ),
        })
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// Sets (or, with `None`, resets) a photo's crop. Undoable (FR-023); with `amend`, folded
/// into the previous step of the same photo, as a drag in the preview does (FR-006).
#[tauri::command]
#[specta::specta]
pub fn set_photo_crop(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    crop: Option<CropFrame>,
    straighten: f32,
    amend: bool,
) -> Result<HistoryState, IpcError> {
    {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        if library.record(id).is_none() {
            return Err(IpcError::new("photo.unknown", "Unknown photo"));
        }
        let mut edits = library.edits(id);
        edits.crop = crop.map(CropFrame::sanitized);
        // Crop and straightening are one undoable step (FR-006).
        edits.straighten = fotollection_core::straighten::sanitize(straighten);
        let mut history = state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        // A drag in the preview amends its first position: one undo step per drag.
        if amend {
            history.amend(&mut library, &[(id, edits)]);
        } else {
            history.apply(&mut library, &[(id, edits)]);
        }
    }
    Ok(changed(&app, &state))
}

/// The places the user renamed (FR-005), copied out so the library lock is not held.
pub(crate) fn place_names(state: &AppState) -> HashMap<u32, String> {
    state
        .library
        .read()
        .map(|l| l.place_names().clone())
        .unwrap_or_default()
}

/// Most photos one culling command may change (IPC input bound, SECURITY.md §2).
pub(crate) const MAX_EDIT_IDS: usize = 10_000;

/// Applies `edit` to each photo as one undoable step (FR-022, FR-023).
pub(crate) fn edit_photos(
    app: &AppHandle,
    state: &AppState,
    ids: &[PhotoId],
    edit: impl Fn(PhotoId, &mut PhotoEdits),
) -> Result<HistoryState, IpcError> {
    edit_photos_as(app, state, ids, None, edit)
}

/// Like [`edit_photos`], recording what the step was (FR-097: a paste, a reset), for the
/// develop view's History.
pub(crate) fn edit_photos_as(
    app: &AppHandle,
    state: &AppState,
    ids: &[PhotoId],
    kind: Option<fotollection_core::history::StepKind>,
    edit: impl Fn(PhotoId, &mut PhotoEdits),
) -> Result<HistoryState, IpcError> {
    if ids.is_empty() || ids.len() > MAX_EDIT_IDS {
        return Err(IpcError::new(
            "photo.invalid_selection",
            "Select between 1 and 10,000 photos",
        ));
    }
    {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        let mut changes = Vec::with_capacity(ids.len());
        for &id in ids {
            if library.record(id).is_none() {
                return Err(IpcError::new("photo.unknown", "Unknown photo"));
            }
            let mut edits = library.edits(id);
            edit(id, &mut edits);
            changes.push((id, edits));
        }
        state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .apply_as(&mut library, &changes, kind);
    }
    Ok(changed(app, state))
}

/// Sets 0–5 stars on photos (FR-022). Larger values are rejected.
#[tauri::command]
#[specta::specta]
pub fn set_photo_rating(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    rating: u8,
) -> Result<HistoryState, IpcError> {
    if rating > 5 {
        return Err(IpcError::new(
            "photo.invalid_rating",
            "Ratings are 0 to 5 stars",
        ));
    }
    edit_photos(&app, &state, &ids, |_, e| e.rating = rating)
}

/// Turns photos a quarter turn (FR-006), lossless; their crops turn with them. Undoable.
#[tauri::command]
#[specta::specta]
pub fn rotate_photos(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    clockwise: bool,
) -> Result<HistoryState, IpcError> {
    edit_photos(&app, &state, &ids, |_, e| {
        e.rotation = (e.rotation + if clockwise { 1 } else { 3 }) % 4;
        e.crop = e.crop.map(|c| c.turned(clockwise));
    })
}

/// Lays the print size flat (`landscape`) or upright for each photo (FR-120): a photo whose
/// own orientation already matches follows it again, the others are turned. One undo step.
/// A collage sheet keeps its own turn (FR-035).
#[tauri::command]
#[specta::specta]
pub fn set_print_orientation(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    landscape: bool,
) -> Result<HistoryState, IpcError> {
    if ids.is_empty() || ids.len() > MAX_EDIT_IDS {
        return Err(IpcError::new(
            "photo.invalid_selection",
            "Select between 1 and 10,000 photos",
        ));
    }
    // Each photo's own orientation, upright, from its header.
    let mut own = std::collections::HashMap::with_capacity(ids.len());
    for &id in &ids {
        let record = state
            .library
            .read()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .record(id)
            .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))?;
        let (w, h) = upright_size(&state, &record)?;
        own.insert(id, w >= h);
    }
    edit_photos_as(&app, &state, &ids, None, |id, e| {
        e.print_turned = own.get(&id).is_some_and(|&l| l != landscape);
    })
}

/// Flags photos as pick or reject, or clears the flag (FR-022).
#[tauri::command]
#[specta::specta]
pub fn set_photo_flag(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    flag: Option<Flag>,
) -> Result<HistoryState, IpcError> {
    edit_photos(&app, &state, &ids, |_, e| e.flag = flag)
}

/// One step of a photo's History (FR-095): its serial number and what it changed.
#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct HistoryStep {
    /// The step's serial number; a u32 is enough for four billion edits in one session.
    pub serial: u32,
    pub edits: Vec<fotollection_core::history::HistoryEdit>,
    /// A paste of copied settings or a reset (FR-097), named so in the list.
    pub kind: Option<fotollection_core::history::StepKind>,
}

/// A photo's develop steps, newest first; the first is where the photo is now.
#[tauri::command]
#[specta::specta]
pub fn photo_history(
    state: State<'_, AppState>,
    id: PhotoId,
) -> Result<Vec<HistoryStep>, IpcError> {
    if state
        .library
        .read()
        .ok()
        .and_then(|l| l.record(id))
        .is_none()
    {
        return Err(IpcError::new("photo.unknown", "Unknown photo"));
    }
    let history = state
        .history
        .lock()
        .map_err(|e| IpcError::internal(e.to_string()))?;
    Ok(history
        .photo_steps(id)
        .into_iter()
        .map(|s| HistoryStep {
            serial: u32::try_from(s.serial).unwrap_or(u32::MAX),
            edits: fotollection_core::history::describe(&s.before, &s.after),
            kind: s.kind,
        })
        .collect())
}

/// Brings a photo back to how it was right after step `serial` of its History, or before
/// its oldest listed step (`None`), as a new undoable step (FR-095). Only what the develop
/// view shows goes back; the rating, flag, basket, date and place stay as they are now.
#[tauri::command]
#[specta::specta]
pub fn restore_photo_state(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
    serial: Option<u32>,
) -> Result<HistoryState, IpcError> {
    let target = {
        let history = state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        let steps = history.photo_steps(id);
        match serial {
            Some(serial) => steps
                .into_iter()
                .find(|s| s.serial == u64::from(serial))
                .map(|s| s.after),
            None => steps.into_iter().last().map(|s| s.before),
        }
    };
    let Some(target) = target else {
        return Err(IpcError::new(
            "history.unknown_step",
            "This step is no longer in the photo's history",
        ));
    };
    edit_photos(&app, &state, &[id], |_, e| *e = e.with_develop_of(&target))
}

/// Puts photos in the print basket, sets them aside, or (`None`) back into the gallery
/// (FR-050). One undoable step; set-aside photos are never deleted.
#[tauri::command]
#[specta::specta]
pub fn set_photo_queue(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<PhotoId>,
    queue: Option<fotollection_core::library::Queue>,
) -> Result<HistoryState, IpcError> {
    edit_photos(&app, &state, &ids, |_, e| e.queue = queue)
}

#[tauri::command]
#[specta::specta]
pub fn undo(app: AppHandle, state: State<'_, AppState>) -> Result<HistoryState, IpcError> {
    {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .undo(&mut library);
    }
    Ok(changed(&app, &state))
}

#[tauri::command]
#[specta::specta]
pub fn redo(app: AppHandle, state: State<'_, AppState>) -> Result<HistoryState, IpcError> {
    {
        let mut library = state
            .library
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        state
            .history
            .lock()
            .map_err(|e| IpcError::internal(e.to_string()))?
            .redo(&mut library);
    }
    Ok(changed(&app, &state))
}

/// Bytes for `fotothumb://localhost/source/{id}`: the upright, uncropped T2 image.
pub fn source_bytes(state: &AppState, id: PhotoId, sheet: bool) -> Result<Vec<u8>, IpcError> {
    let record = state
        .library
        .read()
        .ok()
        .and_then(|l| l.record(id))
        .ok_or_else(|| IpcError::new("photo.unknown", "unknown photo"))?;
    let settings = state
        .settings
        .read()
        .map_err(crate::document::poisoned)?
        .0
        .clone();
    state
        .previews
        .source_jpeg(&record, &settings, sheet, state.codec.as_ref())
        .map_err(|e| shown_error(&e, &record))
}

/// Reopens the session project: re-scans its folders and re-applies the saved edits.
pub fn restore_session(app: &AppHandle) {
    use fotollection_core::project::{self, Loaded};
    let state = app.state::<AppState>();
    let file = match project::load(&state.project_path) {
        Loaded::Ok(file) => file,
        Loaded::Missing => return,
        Loaded::NewerVersion(v) => {
            eprintln!("session project has schema {v}; not opening or overwriting it");
            state.project_writable.store(false, Ordering::Relaxed);
            return;
        }
        Loaded::Corrupt(reason) => {
            eprintln!("session project is invalid ({reason}); starting empty");
            let mut aside = state.project_path.as_os_str().to_owned();
            aside.push(".corrupt");
            let _ = std::fs::rename(&state.project_path, aside);
            return;
        }
    };
    // A folder not here now (a drive not plugged in) keeps its rows, as a project's does:
    // they wait for a relink and every autosave writes them back (ADR-0048). Before, the
    // next autosave dropped its photos' edits.
    let resolved = project::resolve_folders(&file, None);
    let folders: Vec<_> = resolved.iter().filter_map(|r| r.path.clone()).collect();
    let missing: Vec<_> = resolved.into_iter().filter(|r| r.path.is_none()).collect();
    if !missing.is_empty()
        && let Ok(mut pending) = state.pending.lock()
    {
        *pending = Some(crate::state::PendingRelink {
            file: file.clone(),
            missing,
        });
    }
    if folders.is_empty() {
        crate::document::emit(app);
        return;
    }
    crate::document::restore_reference(&state, &file);
    // The session's own print settings (schema v12); a session from before has none and
    // keeps the machine's defaults.
    if let Some(settings) = file.settings.clone() {
        state.install_document_settings(settings);
    }
    import_paths(app, folders);
    if let Ok(mut library) = state.library.write() {
        let summary = project::restore(&mut library, &file);
        if summary.missing + summary.changed > 0 {
            eprintln!(
                "project restore: {} restored, {} missing, {} changed",
                summary.restored, summary.missing, summary.changed
            );
        }
    }
    let count = state
        .library
        .read()
        .map_or(0, |l| u32::try_from(l.len()).unwrap_or(u32::MAX));
    let _ = LibraryChanged { count }.emit(app);
    // Restoring is not an edit: keep the unsaved flag the session had; an untitled session
    // with photos is unsaved, as the session is its only copy.
    let edited = crate::document::restored_edited(
        file.document.as_ref(),
        usize::try_from(count).unwrap_or(usize::MAX),
    );
    changed(app, &state);
    if let Ok(mut doc) = state.document.lock() {
        doc.edited = edited;
    }
    crate::document::emit(app);
}

/// User fonts (FR-042).
#[tauri::command]
#[specta::specta]
pub fn list_fonts(
    state: State<'_, AppState>,
) -> Result<Vec<fotollection_core::fonts::UserFont>, IpcError> {
    Ok(state
        .frame
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .fonts
        .clone())
}

/// Picks an OTF/TTF with a Rust-side dialog, validates it and copies it into the config
/// folder (SECURITY.md §3). Returns the new font, or `None` if cancelled.
#[tauri::command]
#[specta::specta]
pub async fn import_font(
    app: AppHandle,
) -> Result<Option<fotollection_core::fonts::UserFont>, IpcError> {
    use fotollection_core::fonts::{self, LoadedFont, UserFont};
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let picked = app
            .dialog()
            .file()
            .set_title("Choose a font (OTF or TTF)")
            .add_filter("Fonts", &["ttf", "otf"])
            .blocking_pick_file();
        let Some(path) = picked.and_then(|p| p.into_path().ok()) else {
            return Ok(None);
        };
        let size = std::fs::metadata(&path)
            .map_err(|e| IpcError::new("font.unreadable", e.to_string()))?
            .len();
        if size > fonts::MAX_FONT_BYTES as u64 {
            return Err(IpcError::new(
                "font.too_large",
                "The font file is larger than 20 MB",
            ));
        }
        let bytes =
            std::fs::read(&path).map_err(|e| IpcError::new("font.unreadable", e.to_string()))?;
        let copy = bytes.clone();
        let (format, font) =
            fonts::load(bytes).map_err(|e| IpcError::new(e.code(), e.to_string()))?;
        let name: String = path.file_stem().map_or_else(
            || "Font".to_owned(),
            |s| {
                s.to_string_lossy()
                    .chars()
                    .filter(|c| !c.is_control())
                    .take(60)
                    .collect()
            },
        );
        let row = {
            let mut frame = state
                .frame
                .write()
                .map_err(|e| IpcError::internal(e.to_string()))?;
            if frame.fonts.len() >= fonts::MAX_USER_FONTS {
                return Err(IpcError::new("font.too_many", "Too many fonts imported"));
            }
            let id = frame.fonts.iter().map(|f| f.id).max().unwrap_or(0) + 1;
            std::fs::create_dir_all(&state.font_dir)
                .map_err(|e| IpcError::new("font.write_failed", e.to_string()))?;
            fotollection_core::atomic::write_durable(
                &state.font_dir.join(format!("{id}.{}", format.extension())),
                &copy,
            )
            .map_err(|e| IpcError::new("font.write_failed", e.to_string()))?;
            let row = UserFont { id, name, format };
            frame.fonts.push(row.clone());
            frame.loaded_fonts.insert(id, LoadedFont { id, font });
            row
        };
        state.persist();
        Ok(Some(row))
    })
    .await
    .map_err(|e| IpcError::internal(e.to_string()))?
}

/// Removes a user font; the stamp or frame using it falls back to Inter.
#[tauri::command]
#[specta::specta]
pub fn remove_font(app: AppHandle, state: State<'_, AppState>, id: u32) -> Result<(), IpcError> {
    // The postcards' font goes too (settings before frame, the lock order): a font id can be
    // given again later, and a reference left behind would name the new font.
    {
        let mut settings = state
            .settings
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        if settings.0.collage.postcard.font == Some(id) {
            settings.0.collage.postcard.font = None;
        }
    }
    let format = {
        let mut frame = state
            .frame
            .write()
            .map_err(|e| IpcError::internal(e.to_string()))?;
        let format = frame.fonts.iter().find(|f| f.id == id).map(|f| f.format);
        frame.fonts.retain(|f| f.id != id);
        frame.loaded_fonts.remove(&id);
        if frame.settings.font == Some(id) {
            frame.settings.font = None;
        }
        format
    };
    if let Some(format) = format {
        let _ = std::fs::remove_file(state.font_dir.join(format!("{id}.{}", format.extension())));
    }
    state.persist();
    changed(&app, &state);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fr_050_ticked_photos_are_exported_instead_of_the_view() {
        let shown = || vec![PhotoId(1), PhotoId(2), PhotoId(3), PhotoId(4)];
        assert_eq!(export_ids(None, &[], shown), shown());
        assert_eq!(
            export_ids(None, &[PhotoId(3), PhotoId(1), PhotoId(3)], shown),
            vec![PhotoId(3), PhotoId(1)]
        );
        // A tick in another folder tab counts too (FR-056).
        assert_eq!(export_ids(None, &[PhotoId(9)], shown), vec![PhotoId(9)]);
        // The preview's own photo wins over the ticks (FR-055).
        assert_eq!(
            export_ids(Some(PhotoId(2)), &[PhotoId(3)], shown),
            vec![PhotoId(2)]
        );
        assert!(check_ticked(&vec![PhotoId(1); MAX_EDIT_IDS + 1]).is_err());
    }

    /// FR-055: *Export* in the photo preview writes that photo alone: the view is never even
    /// asked for its photos, and the ticks are left out; from a sheet's preview, only the sheet
    /// that holds the photo, whichever half it is in.
    #[test]
    fn fr_055_export_from_the_preview_writes_only_that_photo() {
        let asked = std::cell::Cell::new(false);
        let shown = || {
            asked.set(true);
            vec![PhotoId(1), PhotoId(2)]
        };
        assert_eq!(
            export_ids(Some(PhotoId(7)), &[PhotoId(1), PhotoId(2)], shown),
            vec![PhotoId(7)]
        );
        assert!(!asked.get(), "the view's photos are never listed");
        let pair = |first, second: Option<_>| crate::collage::SheetPair {
            first: PhotoId(first),
            second: second.map(PhotoId),
        };
        let sheets = || vec![pair(1, Some(2)), pair(3, Some(4)), pair(5, None)];
        assert_eq!(
            crate::collage::only_sheet(sheets(), Some(PhotoId(4))),
            vec![pair(3, Some(4))]
        );
        assert_eq!(
            crate::collage::only_sheet(sheets(), Some(PhotoId(5))),
            vec![pair(5, None)]
        );
        assert_eq!(crate::collage::only_sheet(sheets(), None).len(), 3);
    }
}
