// SPDX-License-Identifier: GPL-3.0-only
//! The system's folder picker, in one place for every command that asks for a folder.

/// The system's folder picker. Desktop only: a phone has no folders, so there it picks
/// nothing and the caller does as if cancelled (the iOS app takes photos from Photos instead).
pub fn pick_folder<R: tauri::Runtime>(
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
        drop(dialog);
        None
    }
}
