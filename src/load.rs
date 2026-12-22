use crate::model::*;
use serde::{Serialize, de::DeserializeOwned};
use sha2::{Digest, Sha256};
use std::{fs, io, path::Path};

#[derive(Serialize, Ord, PartialOrd, Eq, PartialEq)]
pub struct Diagnostic {
    pub location: String,
    pub code: &'static str,
    pub message: String,
}

#[derive(Default)]
pub struct Diagnostics(pub Vec<Diagnostic>);
impl Diagnostics {
    pub fn add(&mut self, at: &str, code: &'static str, message: impl Into<String>) {
        self.0.push(Diagnostic {
            location: at.into(),
            code,
            message: message.into(),
        });
    }
    pub fn count(&self, level: char) -> usize {
        self.0.iter().filter(|d| d.code.starts_with(level)).count()
    }
}

#[derive(Default)]
pub struct Input {
    pub files: Vec<(String, DomainFile)>,
    pub quotes: Option<QuotesFile>,
    pub hash: String,
}

pub const QUOTES: &str = "data/quotes.json";

// Derive also accepts positional arrays for structs and tagged objects for
// unit enums. The schema only allows records and strings respectively.
// Parse the typed form first so duplicate keys retain their line and column.
pub fn decode<T: DeserializeOwned + Serialize>(bytes: &[u8]) -> serde_json::Result<T> {
    let typed: T = serde_json::from_slice(bytes)?;
    let raw: serde_json::Value = serde_json::from_slice(bytes)?;
    if raw != serde_json::to_value(&typed)? {
        return Err(serde::de::Error::custom(
            "expected JSON objects for records and strings for enum values",
        ));
    }
    Ok(typed)
}

impl Input {
    pub fn dates(&self) -> impl Iterator<Item = (&str, &str)> {
        self.files
            .iter()
            .map(|(p, f)| (p.as_str(), f.as_of.as_str()))
            .chain(self.quotes.iter().map(|q| (QUOTES, q.as_of.as_str())))
    }

    pub fn load(base: &Path, d: &mut Diagnostics) -> io::Result<Self> {
        let mut paths = Vec::new();
        let dir = Path::new("data/domains");
        if base.join(dir).try_exists()? {
            for entry in fs::read_dir(base.join(dir))? {
                let path = dir.join(entry?.file_name());
                if path.extension().is_some_and(|x| x == "json") {
                    paths.push(path);
                }
            }
        }
        if base.join(QUOTES).try_exists()? {
            paths.push(QUOTES.into());
        }
        paths.sort();
        let mut input = Self::default();
        let mut digest = Sha256::new();
        for path in paths {
            let name = path
                .to_str()
                .ok_or_else(|| io::Error::other("non-UTF-8 source path"))?;
            let bytes =
                fs::read(base.join(&path)).map_err(|e| io::Error::other(format!("{name} {e}")))?;
            for part in [name.as_bytes(), &bytes] {
                digest.update((part.len() as u64).to_be_bytes());
                digest.update(part);
            }
            let result = if name == QUOTES {
                decode(&bytes).map(|q| input.quotes = Some(q))
            } else {
                decode(&bytes).map(|f| input.files.push((name.into(), f)))
            };
            if let Err(error) = result {
                d.add(name, "E01", error.to_string());
            }
        }
        input.hash = format!("sha256:{:x}", digest.finalize());
        Ok(input)
    }
}
