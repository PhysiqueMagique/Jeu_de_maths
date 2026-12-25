// Le fichier de sauvegarde (progres.json) et ses copies de secours.
// Tout se passe dans un dossier reçu en paramètre : les tests (cargo test) utilisent un dossier temporaire.

use chrono::{Local, NaiveDateTime};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const FICHIER: &str = "progres.json";
/// Sous-dossier des copies de secours, à côté de progres.json.
const COPIES: &str = "copies de secours";
/// Nom d'une copie : sa date et son heure locales, donc l'ordre alphabétique est l'ordre du temps.
const NOM_COPIE: &str = "progres-%Y-%m-%d-%Hh%Mm%S.json";
/// Une nouvelle copie quand la dernière a au moins 30 minutes; on garde les 20 plus récentes.
const MINUTES_ENTRE_COPIES: i64 = 30;
const COPIES_GARDEES: usize = 20;

fn lisible(contenu: &[u8]) -> bool {
    serde_json::from_slice::<serde::de::IgnoredAny>(contenu).is_ok()
}

/// Les copies de secours, de la plus ancienne à la plus récente.
fn copies(dossier: &Path) -> Vec<(NaiveDateTime, PathBuf)> {
    let Ok(entrees) = fs::read_dir(dossier.join(COPIES)) else {
        return Vec::new();
    };
    let mut liste: Vec<_> = entrees
        .flatten()
        .filter_map(|e| {
            let date = NaiveDateTime::parse_from_str(&e.file_name().to_string_lossy(), NOM_COPIE).ok()?;
            Some((date, e.path()))
        })
        .collect();
    liste.sort();
    liste
}

/// Garde une copie de progres.json avant qu'il soit remplacé, si la dernière copie est assez vieille.
fn garder_copie(dossier: &Path, maintenant: NaiveDateTime) -> std::io::Result<()> {
    let mut liste = copies(dossier);
    if let Some((derniere, _)) = liste.last() {
        // valeur absolue : si l'horloge de l'ordinateur a reculé, on ne reste pas sans copie
        if (maintenant - *derniere).num_minutes().abs() < MINUTES_ENTRE_COPIES {
            return Ok(());
        }
    }
    let fichier = dossier.join(FICHIER);
    if !fichier.exists() {
        return Ok(());
    }
    let contenu = fs::read(&fichier)?;
    if !lisible(&contenu) {
        return Ok(()); // une copie abîmée ne servirait à rien
    }
    fs::create_dir_all(dossier.join(COPIES))?;
    let copie = dossier.join(COPIES).join(maintenant.format(NOM_COPIE).to_string());
    fs::write(&copie, contenu)?;
    liste.push((maintenant, copie));
    let trop = liste.len().saturating_sub(COPIES_GARDEES);
    for (_, vieille) in &liste[..trop] {
        fs::remove_file(vieille)?;
    }
    Ok(())
}

/// Écrit d'abord dans un fichier temporaire, puis le renomme :
/// une coupure de courant ne peut pas laisser un progres.json à moitié écrit.
pub fn ecrire(dossier: &Path, contenu: &str) -> Result<(), String> {
    // un problème avec les copies ne doit jamais empêcher la vraie sauvegarde
    let _ = garder_copie(dossier, Local::now().naive_local());
    let tmp = dossier.join("progres.json.tmp");
    fs::write(&tmp, contenu.as_bytes()).map_err(|e| e.to_string())?;
    fs::rename(&tmp, dossier.join(FICHIER)).map_err(|e| e.to_string())
}

/// Contenu de progres.json, ou rien si le fichier n'existe pas encore.
/// S'il est illisible, on le met de côté et on reprend la copie de secours lisible la plus récente.
/// Sans copie lisible, on rend le texte tel quel : la page le met de côté elle-même (mettre_de_cote).
pub fn lire(dossier: &Path) -> Result<Option<String>, String> {
    let f = dossier.join(FICHIER);
    if !f.exists() {
        return Ok(None);
    }
    let brut = fs::read(&f).map_err(|e| e.to_string())?;
    // le Bloc-notes peut ajouter une marque invisible (BOM) au début du fichier
    let brut = brut.strip_prefix(b"\xef\xbb\xbf").unwrap_or(&brut);
    if !lisible(brut) {
        for (_, copie) in copies(dossier).iter().rev() {
            let Ok(texte) = fs::read_to_string(copie) else { continue };
            if !lisible(texte.as_bytes()) {
                continue;
            }
            mettre_de_cote(dossier)?;
            fs::write(&f, &texte).map_err(|e| e.to_string())?;
            return Ok(Some(texte));
        }
    }
    Ok(Some(String::from_utf8_lossy(brut).into_owned()))
}

/// Si progres.json est illisible, on le met de côté (sans l'effacer) avant de repartir.
pub fn mettre_de_cote(dossier: &Path) -> Result<String, String> {
    let secondes = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|t| t.as_secs())
        .unwrap_or(0);
    let nom = format!("progres-illisible-{secondes}.json");
    fs::rename(dossier.join(FICHIER), dossier.join(&nom)).map_err(|e| e.to_string())?;
    Ok(nom)
}

pub fn chemin(dossier: &Path) -> PathBuf {
    dossier.join(FICHIER)
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Duration;

    fn dossier(nom: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("jeu-de-maths-{nom}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }
    fn a(minutes: i64) -> NaiveDateTime {
        NaiveDateTime::parse_from_str("2026-12-24 15:00:00", "%Y-%m-%d %H:%M:%S").unwrap() + Duration::minutes(minutes)
    }

    #[test]
    fn premiere_sauvegarde_puis_copie_de_l_ancienne() {
        let d = dossier("premiere");
        assert_eq!(lire(&d).unwrap(), None);
        ecrire(&d, r#"{"or":1}"#).unwrap();
        assert!(copies(&d).is_empty());
        ecrire(&d, r#"{"or":2}"#).unwrap();
        ecrire(&d, r#"{"or":3}"#).unwrap(); // moins de 30 minutes : pas de deuxième copie
        let l = copies(&d);
        assert_eq!(l.len(), 1);
        assert_eq!(fs::read_to_string(&l[0].1).unwrap(), r#"{"or":1}"#);
        assert_eq!(lire(&d).unwrap().unwrap(), r#"{"or":3}"#);
    }

    #[test]
    fn une_copie_par_demi_heure_et_vingt_au_plus() {
        let d = dossier("vingt");
        for i in 0..60 {
            fs::write(d.join(FICHIER), format!(r#"{{"or":{i}}}"#)).unwrap();
            garder_copie(&d, a(10 * i)).unwrap();
        }
        // 60 sauvegardes aux 10 minutes : copies à 0, 30, 60… 570 (20 copies)
        let l = copies(&d);
        assert_eq!(l.len(), 20);
        assert_eq!(fs::read_to_string(&l[19].1).unwrap(), r#"{"or":57}"#);
        garder_copie(&d, a(700)).unwrap();
        let l = copies(&d);
        assert_eq!(l.len(), 20);
        assert_eq!(l[0].0, a(30)); // la plus vieille est partie
        garder_copie(&d, a(-500)).unwrap(); // l'horloge a reculé
        assert_eq!(copies(&d).len(), 20);
    }

    #[test]
    fn fichier_abime_reprend_la_derniere_copie_lisible() {
        let d = dossier("abime");
        for (i, t) in [r#"{"or":5}"#, r#"{"or":9}"#].iter().enumerate() {
            fs::write(d.join(FICHIER), t).unwrap();
            garder_copie(&d, a(60 * i as i64)).unwrap();
        }
        fs::write(d.join(COPIES).join(a(120).format(NOM_COPIE).to_string()), "{\"or\":").unwrap(); // copie abîmée
        fs::write(d.join(COPIES).join("notes.txt"), "autre fichier").unwrap();
        fs::write(d.join(FICHIER), "{\"or\": 12").unwrap();
        assert_eq!(lire(&d).unwrap().unwrap(), r#"{"or":9}"#);
        assert_eq!(fs::read_to_string(d.join(FICHIER)).unwrap(), r#"{"or":9}"#);
        let garde = fs::read_dir(&d).unwrap().flatten().any(|e| e.file_name().to_string_lossy().starts_with("progres-illisible-"));
        assert!(garde);
        assert!(d.join(COPIES).join("notes.txt").exists());
    }

    #[test]
    fn fichier_abime_sans_copie_rend_le_texte() {
        let d = dossier("sans-copie");
        fs::write(d.join(FICHIER), "pas du JSON").unwrap();
        assert_eq!(lire(&d).unwrap().unwrap(), "pas du JSON");
        garder_copie(&d, a(0)).unwrap();
        assert!(copies(&d).is_empty());
    }

    #[test]
    fn marque_du_bloc_notes_et_copies_impossibles() {
        let d = dossier("divers");
        fs::write(d.join(FICHIER), b"\xef\xbb\xbf{\"or\":4}").unwrap();
        assert_eq!(lire(&d).unwrap().unwrap(), r#"{"or":4}"#);
        fs::write(d.join(FICHIER), r#"{"or":4}"#).unwrap();
        fs::write(d.join(COPIES), "un fichier à la place du dossier").unwrap();
        ecrire(&d, r#"{"or":6}"#).unwrap(); // la copie échoue, la sauvegarde passe
        assert_eq!(lire(&d).unwrap().unwrap(), r#"{"or":6}"#);
    }
}
