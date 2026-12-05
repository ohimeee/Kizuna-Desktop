//! `kimg://` image route for manga covers and pages. The webview can't send each source's
//! required headers (Referer, cookies, custom image interceptors), so images are fetched by the
//! extension host with the source's own client, cached on disk, then served from here.
//!
//!   kimg://localhost/i?s=<source id>&u=<image url>    direct image
//!   kimg://localhost/i?s=<source id>&p=<page url>     image URL resolved from a reader page
//!
//! (On Windows the webview addresses it as http://kimg.localhost/...)

use std::collections::HashMap;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, anyhow};
use tauri::http::{Response, StatusCode, header};

use super::ExtHost;

pub fn handle(
    host: &ExtHost,
    plugins: &crate::plugins::PluginStore,
    cache_dir: &Path,
    downloads: &crate::downloads::Downloads,
    db: &crate::db::Db,
    uri: &str,
) -> Response<Vec<u8>> {
    match serve(host, plugins, cache_dir, downloads, db, uri) {
        Ok((bytes, mime)) => Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, mime)
            .header(header::CACHE_CONTROL, "max-age=604800")
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .body(bytes)
            .unwrap(),
        Err(e) => Response::builder()
            .status(StatusCode::BAD_GATEWAY)
            .header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .body(format!("{e:#}").into_bytes())
            .unwrap(),
    }
}

fn serve(
    host: &ExtHost,
    plugins: &crate::plugins::PluginStore,
    cache_dir: &Path,
    downloads: &crate::downloads::Downloads,
    db: &crate::db::Db,
    uri: &str,
) -> Result<(Vec<u8>, &'static str)> {
    let parsed = url::Url::parse(uri).with_context(|| format!("bad image url {uri}"))?;
    // A downloaded page: `?l=<chapter id>/<file>`, only ever a page of a downloaded chapter.
    if let Some((_, l)) = parsed.query_pairs().find(|(k, _)| k == "l") {
        let path = downloads.page_file(db, &l).ok_or_else(|| anyhow!("bad local page {l}"))?;
        let bytes = std::fs::read(&path).with_context(|| format!("reading {}", path.display()))?;
        let mime = sniff(&bytes);
        return Ok((bytes, mime));
    }
    let mut source = None;
    let mut image = None;
    let mut page = None;
    for (k, v) in parsed.query_pairs() {
        match k.as_ref() {
            "s" => source = Some(v.into_owned()),
            "u" => image = Some(v.into_owned()),
            "p" => page = Some(v.into_owned()),
            _ => {}
        }
    }
    let source = source.ok_or_else(|| anyhow!("missing source"))?;
    let key = match (&image, &page) {
        (Some(u), _) => format!("{source}|{u}"),
        (None, Some(p)) => format!("{source}|page|{p}"),
        _ => anyhow::bail!("missing image or page url"),
    };
    let path: PathBuf = cache_dir.join(format!("{:x}", md5::compute(key.as_bytes())));

    if !path.is_file() && let Ok(plugin) = plugins.path_for(&source) {
        let url = image.clone().or_else(|| page.clone()).ok_or_else(|| anyhow!("missing image url"))?;
        std::fs::create_dir_all(cache_dir)?;
        plugin_image(&plugin, &url, &HashMap::new(), &path)?;
    }
    if !path.is_file() {
        let url = match (image, page) {
            (Some(u), _) => u,
            (None, Some(p)) => super::image_url(host, &source, &p)?,
            _ => unreachable!(),
        };
        std::fs::create_dir_all(cache_dir)?;
        super::image(host, &source, &url, &path)?;
    }
    let bytes = std::fs::read(&path)?;
    let mime = sniff(&bytes);
    Ok((bytes, mime))
}

/// Downloads an image for a JS manga plugin (page URLs are already image URLs), sending the
/// site as Referer, which image hosts commonly require, plus the plugin's own `imageHeaders`.
/// `page_headers` (a page's own headers from `pageList`) win over both. Used by the image route
/// and by chapter downloads.
pub fn plugin_image(plugin: &Path, url: &str, page_headers: &HashMap<String, String>, out: &Path) -> Result<()> {
    let mut headers = plugin_headers(plugin);
    headers.extend(page_headers.clone());
    let _slot = Slot::take();
    // One retry: a grid asks for a whole page of covers at once, and on a slow phone or network
    // a single timeout or reset shouldn't leave a placeholder for good.
    crate::plugins::http::HTTP.download_with(url, &headers, out).or_else(|e| {
        std::thread::sleep(std::time::Duration::from_millis(800));
        crate::plugins::http::HTTP.download_with(url, &headers, out).map_err(|e2| e2.context(format!("first try: {e:#}")))
    })
}

/// Referer + `imageHeaders` of a plugin, cached per file and modification time: reading them
/// means running the plugin script, which a grid of covers would otherwise do for every image.
fn plugin_headers(plugin: &Path) -> HashMap<String, String> {
    use std::sync::{LazyLock, Mutex};
    type Cache = HashMap<PathBuf, (Option<std::time::SystemTime>, HashMap<String, String>)>;
    static CACHE: LazyLock<Mutex<Cache>> = LazyLock::new(Default::default);
    let modified = std::fs::metadata(plugin).and_then(|m| m.modified()).ok();
    if let Some((m, h)) = CACHE.lock().unwrap().get(plugin)
        && *m == modified
    {
        return h.clone();
    }
    let mut headers = HashMap::new();
    if let Ok(info) = crate::plugins::load_info(plugin) {
        headers.insert("Referer".to_string(), format!("{}/", info.base_url.trim_end_matches('/')));
        headers.extend(info.image_headers);
        CACHE.lock().unwrap().insert(plugin.to_path_buf(), (modified, headers.clone()));
    }
    headers
}

/// At most a few image downloads at once (a cover grid asks for ~24 together); the rest wait.
struct Slot;
const MAX_IMAGE_DOWNLOADS: usize = 6;
static SLOTS: (std::sync::Mutex<usize>, std::sync::Condvar) = (std::sync::Mutex::new(0), std::sync::Condvar::new());
impl Slot {
    fn take() -> Slot {
        let mut used = SLOTS.0.lock().unwrap();
        while *used >= MAX_IMAGE_DOWNLOADS {
            used = SLOTS.1.wait(used).unwrap();
        }
        *used += 1;
        Slot
    }
}
impl Drop for Slot {
    fn drop(&mut self) {
        *SLOTS.0.lock().unwrap() -= 1;
        SLOTS.1.notify_one();
    }
}

/// File extension for saved pages, from the file's magic bytes.
pub fn extension(b: &[u8]) -> &'static str {
    match sniff(b) {
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/gif" => "gif",
        "image/webp" => "webp",
        "image/avif" => "avif",
        "image/jxl" => "jxl",
        _ => "bin",
    }
}

/// Content type from the file's magic bytes (the cache doesn't keep headers).
fn sniff(b: &[u8]) -> &'static str {
    match b {
        [0xFF, 0xD8, 0xFF, ..] => "image/jpeg",
        [0x89, b'P', b'N', b'G', ..] => "image/png",
        [b'G', b'I', b'F', b'8', ..] => "image/gif",
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => "image/webp",
        [_, _, _, _, b'f', b't', b'y', b'p', b'a', b'v', b'i', b'f', ..] => "image/avif",
        [0xFF, 0x0A, ..] | [0, 0, 0, 0x0C, b'J', b'X', b'L', b' ', ..] => "image/jxl",
        _ => "application/octet-stream",
    }
}

/// Bytes used by the image cache.
pub fn cache_size(dir: &Path) -> u64 {
    std::fs::read_dir(dir)
        .map(|it| it.flatten().filter_map(|e| e.metadata().ok()).map(|m| m.len()).sum())
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::sniff;

    #[test]
    fn sniffs_common_formats() {
        assert_eq!(sniff(&[0xFF, 0xD8, 0xFF, 0xE0]), "image/jpeg");
        assert_eq!(sniff(b"\x89PNG\r\n"), "image/png");
        assert_eq!(sniff(b"RIFF\0\0\0\0WEBPVP8"), "image/webp");
    }
}
