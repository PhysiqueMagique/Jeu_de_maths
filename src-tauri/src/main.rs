// Application Windows du jeu de maths.
// Le jeu lui-même est en HTML (dossier dist/). Ce programme ajoute :
//  - la sauvegarde dans Documents\Jeu de maths\progres.json et ses copies de secours (sauvegarde.rs)
//  - les mises à jour (plugin updater) et le redémarrage (plugin process)
//  - une seule fenêtre du jeu à la fois (plugin single-instance)

// Pas de fenêtre de console noire en version finale.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod sauvegarde;

use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

/// Documents\Jeu de maths (créé au besoin).
/// Si le dossier Documents est introuvable, on se rabat sur le dossier de données de l'application.
fn dossier(app: &AppHandle) -> Result<PathBuf, String> {
    let d = match app.path().document_dir() {
        Ok(documents) => documents.join("Jeu de maths"),
        Err(_) => app.path().app_data_dir().map_err(|e| e.to_string())?,
    };
    fs::create_dir_all(&d).map_err(|e| format!("Impossible de créer {}: {e}", d.display()))?;
    Ok(d)
}

#[tauri::command]
fn chemin_progres(app: AppHandle) -> Result<String, String> {
    Ok(sauvegarde::chemin(&dossier(&app)?).to_string_lossy().into_owned())
}

#[tauri::command]
fn lire_progres(app: AppHandle) -> Result<Option<String>, String> {
    sauvegarde::lire(&dossier(&app)?)
}

#[tauri::command]
fn ecrire_progres(app: AppHandle, contenu: String) -> Result<(), String> {
    sauvegarde::ecrire(&dossier(&app)?, &contenu)
}

#[tauri::command]
fn mettre_de_cote(app: AppHandle) -> Result<String, String> {
    sauvegarde::mettre_de_cote(&dossier(&app)?)
}

fn main() {
    tauri::Builder::default()
        // Doit rester le premier plugin. Deux fenêtres ouvertes se remplaceraient l'une l'autre la sauvegarde :
        // si on relance le jeu, on ramène la fenêtre déjà ouverte.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _dossier| {
            if let Some(fenetre) = app.get_webview_window("main") {
                let _ = fenetre.unminimize();
                let _ = fenetre.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            chemin_progres,
            lire_progres,
            ecrire_progres,
            mettre_de_cote
        ])
        .run(tauri::generate_context!())
        .expect("Le jeu n'a pas pu démarrer");
}
