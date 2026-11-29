// SPDX-License-Identifier: GPL-3.0-only
//! *Show in Finder* / *Show in Explorer* (FR-117, FR-148): a photo's file, or a folder of the
//! library, selected in the system's file manager. The path is the library's, looked up from the
//! id in Rust, never one from the webview (SECURITY §2).

// Tauri commands take `AppHandle` and `State` by value.
#![allow(clippy::needless_pass_by_value)]

use std::path::PathBuf;

use fotollection_core::library::PhotoId;
use tauri::{AppHandle, State};
use tauri_plugin_opener::OpenerExt;

use crate::state::{AppState, IpcError};

/// The file of photo `id`, when the library knows it and it is still on the disk.
fn photo_file(state: &AppState, id: PhotoId) -> Result<PathBuf, IpcError> {
    let record = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .record(id)
        .ok_or_else(|| IpcError::new("photo.unknown", "Unknown photo"))?;
    if record.path.is_file() {
        Ok(record.path)
    } else {
        Err(IpcError::new(
            "photo.file_gone",
            "The photo's file is no longer there",
        ))
    }
}

/// Shows photo `id`'s file in Finder or Explorer, selected.
#[tauri::command]
#[specta::specta]
pub fn reveal_photo(
    app: AppHandle,
    state: State<'_, AppState>,
    id: PhotoId,
) -> Result<(), IpcError> {
    let path = photo_file(&state, id)?;
    app.opener()
        .reveal_item_in_dir(path)
        .map_err(|e| IpcError::new("photo.file_gone", e.to_string()))
}

/// The folder `folder` of the library, when it is still on the disk.
fn folder_path(state: &AppState, folder: u16) -> Result<PathBuf, IpcError> {
    let path = state
        .library
        .read()
        .map_err(|e| IpcError::internal(e.to_string()))?
        .folders()
        .get(usize::from(folder))
        .cloned()
        .ok_or_else(|| IpcError::new("folder.unknown", "Unknown folder"))?;
    if path.is_dir() {
        Ok(path)
    } else {
        Err(IpcError::new(
            "folder.gone",
            "The folder is no longer there",
        ))
    }
}

/// Shows folder `folder` of the library in Finder or Explorer, selected in its parent, as
/// VS Code's *Reveal in Finder* (FR-148).
#[tauri::command]
#[specta::specta]
pub fn reveal_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    folder: u16,
) -> Result<(), IpcError> {
    let path = folder_path(&state, folder)?;
    app.opener()
        .reveal_item_in_dir(path)
        .map_err(|e| IpcError::new("folder.gone", e.to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A photo the library does not know is refused, never looked up on the disk.
    #[test]
    fn fr_148_an_unknown_photo_is_not_revealed() -> Result<(), std::io::Error> {
        let dir = tempfile::tempdir()?;
        let config = dir.path().join("config");
        std::fs::create_dir_all(&config)?;
        let state = AppState::new(
            dir.path().join("thumbs"),
            &config,
            dir.path().join("projects/session.fotollection"),
        )
        .unwrap_or_else(|e| panic!("no app state: {e}"));
        let refused = photo_file(&state, PhotoId(7)).err().map(|e| e.code);
        assert_eq!(refused.as_deref(), Some("photo.unknown"));
        let refused = folder_path(&state, 3).err().map(|e| e.code);
        assert_eq!(refused.as_deref(), Some("folder.unknown"));
        Ok(())
    }
}
