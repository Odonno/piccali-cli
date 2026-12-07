use crate::assets::FrontendAssets;
use crate::format;
use crate::models::Document;
use crate::parser::{AssetRef, ImageRef};
use color_eyre::eyre::{Result, eyre};
use std::collections::HashMap;
use std::io::Cursor;
use std::path::PathBuf;
use std::sync::{Arc, OnceLock};
use std::thread;
use tiny_http::{Header, Response, Server};

/// Shared server state, cheaply cloneable across threads via `Arc`.
struct ServerState {
    /// Lazily-generated `data.json` payload (populated on first request).
    data_json: OnceLock<Result<String, String>>,
    /// Lazily-generated `metadata.json` payload (populated on first request).
    metadata_json: OnceLock<Result<String, String>>,
    /// The parsed document — needed to produce `data.json` on demand.
    document: Document,
    /// Page title — needed to produce `metadata.json` on demand.
    title: String,
    /// Feature flags — included in `metadata.json`.
    features: format::MetadataFeatures,
    /// CLI version for the viewer's branding footer; `None` omits it from `metadata.json`.
    version: Option<String>,
    /// Normalized test report served at `/report.json` and marked in `metadata.json`; `None` serves 404.
    test_report: Option<format::TestReport>,
    /// Normalized E2E report served at `/e2e-report.json` and marked in `metadata.json`; `None` serves 404.
    e2e_report: Option<format::E2eReport>,
    /// Map from `/e2e-report/{output_name}` → source path of a file-backed attachment on disk.
    e2e_attachments: HashMap<String, PathBuf>,
    /// Map from `/images/{output_name}` → absolute source path on disk.
    /// Used to serve local images referenced in feature descriptions.
    images: HashMap<String, PathBuf>,
    /// Map from URL path (e.g. `icons/logo.png`) → absolute source path on disk.
    /// Used to serve additional asset files specified via `--assets`.
    assets: HashMap<String, PathBuf>,
    /// Original asset refs, kept for metadata generation.
    asset_refs: Vec<AssetRef>,
}

impl ServerState {
    fn get_data_json(&self) -> std::result::Result<&str, &str> {
        self.data_json
            .get_or_init(|| format::format_json(&self.document).map_err(|e| e.to_string()))
            .as_deref()
            .map_err(|e| e.as_str())
    }

    fn get_metadata_json(&self) -> std::result::Result<&str, &str> {
        self.metadata_json
            .get_or_init(|| {
                format::format_metadata(
                    &self.title,
                    &self.asset_refs,
                    &self.features,
                    self.version.as_deref(),
                    self.test_report.as_ref().map(format::TestReport::meta),
                    self.e2e_report.as_ref().map(format::E2eReport::meta),
                )
                .map_err(|e| e.to_string())
            })
            .as_deref()
            .map_err(|e| e.as_str())
    }

    /// `/report.json`, or `None` when no test report was imported.
    fn get_report_json(&self) -> Option<std::result::Result<String, String>> {
        self.test_report
            .as_ref()
            .map(|report| serde_json::to_string_pretty(report).map_err(|e| e.to_string()))
    }

    /// `/e2e-report.json`, or `None` when no E2E report was imported.
    fn get_e2e_report_json(&self) -> Option<std::result::Result<String, String>> {
        self.e2e_report
            .as_ref()
            .map(|report| serde_json::to_string_pretty(report).map_err(|e| e.to_string()))
    }
}

/// What the built-in HTTP server writes into `metadata.json` (and `report.json`).
pub struct ServerOptions {
    pub features: format::MetadataFeatures,
    /// CLI version for the viewer's branding footer; `None` omits it from `metadata.json`.
    pub version: Option<String>,
    /// Normalized report imported with `--test-report`; `None` serves 404 at `/report.json`.
    pub test_report: Option<format::TestReport>,
    /// Normalized E2E report imported with `--e2e-report`; `None` serves 404 at `/e2e-report.json`.
    /// Its file-backed attachments are served at `/e2e-report/{output_name}` from their source paths.
    pub e2e_report: Option<format::E2eReport>,
}

/// Start a local HTTP server on `port`, serving the embedded frontend and the
/// lazily-generated JSON data for the given `document` and `title`.
///
/// `image_refs` is the list of local images referenced in feature descriptions.
/// They are served at `/images/{output_name}` directly from disk.
///
/// `asset_refs` is the optional list of additional asset files specified via
/// `--assets`. They are served at `/{rel_path}` before the SPA fallback.
///
/// `options` carries what goes into `metadata.json`: feature flags, the CLI version (`None`
/// hides the viewer's branding), the normalized report imported with `--test-report`
/// (served at `/report.json`; its presence in `metadata.json` shows the Test report section) and
/// the E2E report imported with `--e2e-report` (served at `/e2e-report.json`, its file-backed
/// attachments at `/e2e-report/{name}`; `metadata.e2eReport` shows the E2E report section).
///
/// Requests are handled concurrently — each incoming request is dispatched to a
/// new thread so that parallel browser requests (assets + data) never block each
/// other.
///
/// Blocks the calling thread until the process exits. Returns `Err` if the
/// server socket cannot be bound.
pub fn serve(
    port: u16,
    document: Document,
    title: String,
    image_refs: Vec<ImageRef>,
    asset_refs: Vec<AssetRef>,
    options: ServerOptions,
) -> Result<()> {
    let addr = format!("127.0.0.1:{port}");
    let server =
        Server::http(&addr).map_err(|e| eyre!("Failed to start HTTP server on {addr}: {e}"))?;

    let url = format!("http://{addr}");
    eprintln!("Piccali server running at {url}");
    eprintln!("Press Ctrl+C to stop.");

    // Build the images lookup map.
    let images: HashMap<String, PathBuf> = image_refs
        .into_iter()
        .map(|r| (r.output_name, r.src_path))
        .collect();

    // Build the assets lookup map (rel_path → src_path).
    let assets: HashMap<String, PathBuf> = asset_refs
        .iter()
        .map(|r| (r.rel_path.clone(), r.src_path.clone()))
        .collect();

    let state = Arc::new(ServerState {
        data_json: OnceLock::new(),
        metadata_json: OnceLock::new(),
        document,
        title,
        features: options.features,
        version: options.version,
        e2e_attachments: options
            .e2e_report
            .iter()
            .flat_map(|r| r.report.attachments.iter())
            .map(|a| (a.output_name.clone(), a.src_path.clone()))
            .collect(),
        test_report: options.test_report,
        e2e_report: options.e2e_report,
        images,
        assets,
        asset_refs,
    });

    for request in server.incoming_requests() {
        let state = Arc::clone(&state);

        thread::spawn(move || {
            handle_request(request, &state);
        });
    }

    Ok(())
}

fn handle_request(request: tiny_http::Request, state: &ServerState) {
    let raw_path = request.url().to_string();
    // Strip query string / fragment
    let path = raw_path.split('?').next().unwrap_or("/");

    let (body, mime, status): (Vec<u8>, &str, u16) = if path == "/data.json" {
        match state.get_data_json() {
            Ok(json) => (json.as_bytes().to_vec(), "application/json", 200),
            Err(e) => (e.as_bytes().to_vec(), "text/plain", 500),
        }
    } else if path == "/metadata.json" {
        match state.get_metadata_json() {
            Ok(json) => (json.as_bytes().to_vec(), "application/json", 200),
            Err(e) => (e.as_bytes().to_vec(), "text/plain", 500),
        }
    } else if path == "/report.json" {
        match state.get_report_json() {
            Some(Ok(json)) => (json.into_bytes(), "application/json", 200),
            Some(Err(e)) => (e.into_bytes(), "text/plain", 500),
            None => (b"No test report".to_vec(), "text/plain", 404),
        }
    } else if path == "/e2e-report.json" {
        match state.get_e2e_report_json() {
            Some(Ok(json)) => (json.into_bytes(), "application/json", 200),
            Some(Err(e)) => (e.into_bytes(), "text/plain", 500),
            None => (b"No e2e report".to_vec(), "text/plain", 404),
        }
    } else if let Some(name) = path.strip_prefix("/e2e-report/") {
        // A file-backed Playwright attachment, read from where the report says it is.
        match state.e2e_attachments.get(decode_url_path(name).as_ref()) {
            Some(src_path) => match std::fs::read(src_path) {
                Ok(bytes) => (
                    bytes,
                    mime_guess::from_path(name)
                        .first_raw()
                        .unwrap_or("application/octet-stream"),
                    200,
                ),
                Err(e) => (
                    format!("Failed to read attachment: {e}").into_bytes(),
                    "text/plain",
                    500,
                ),
            },
            None => (b"Attachment not found".to_vec(), "text/plain", 404),
        }
    } else if let Some(image_name) = path.strip_prefix("/images/") {
        // Serve a local image from disk.
        let decoded_image_name = decode_url_path(image_name);
        match state.images.get(decoded_image_name.as_ref()) {
            Some(src_path) => match std::fs::read(src_path) {
                Ok(bytes) => {
                    let mime = mime_for(image_name);
                    (bytes, mime, 200)
                }
                Err(e) => (
                    format!("Failed to read image: {e}").into_bytes(),
                    "text/plain",
                    500,
                ),
            },
            None => (b"Image not found".to_vec(), "text/plain", 404),
        }
    } else {
        // Resolve asset path: strip leading '/'
        let asset_path = if path == "/" {
            "index.html"
        } else {
            path.trim_start_matches('/')
        };

        match FrontendAssets::get(asset_path) {
            Some(file) => {
                let mime = mime_for(asset_path);
                (file.data.into_owned(), mime, 200)
            }
            None => {
                // Check user-provided assets before falling back to SPA index.html.
                let decoded_asset_path = decode_url_path(asset_path);
                if let Some(src_path) = state.assets.get(decoded_asset_path.as_ref()) {
                    match std::fs::read(src_path) {
                        Ok(bytes) => {
                            let mime = mime_for(asset_path);
                            (bytes, mime, 200)
                        }
                        Err(e) => (
                            format!("Failed to read asset: {e}").into_bytes(),
                            "text/plain",
                            500,
                        ),
                    }
                } else {
                    // SPA fallback: serve index.html for any unrecognised path so
                    // that client-side routing works correctly.
                    match FrontendAssets::get("index.html") {
                        Some(file) => (file.data.into_owned(), "text/html; charset=utf-8", 200),
                        None => (b"Not Found".to_vec(), "text/plain", 404),
                    }
                }
            }
        }
    };

    let content_type =
        Header::from_bytes("Content-Type", mime).expect("Content-Type header is always valid");

    // Force Content-Length (not Transfer-Encoding: chunked) by setting the
    // chunked threshold above any realistic response size. tiny_http defaults
    // to chunked for bodies >= 32 KB, which prevents browsers from executing
    // large JS modules served without a Content-Length.
    let response = Response::new(
        tiny_http::StatusCode(status),
        vec![content_type],
        Cursor::new(body.clone()),
        Some(body.len()),
        None,
    )
    .with_chunked_threshold(usize::MAX);

    if let Err(e) = request.respond(response) {
        eprintln!("Warning: failed to send response: {e}");
    }
}

fn decode_url_path(path: &str) -> std::borrow::Cow<'_, str> {
    url_escape::decode(path)
}

/// Map a file extension to the appropriate MIME type.
fn mime_for(path: &str) -> &'static str {
    let ext = path.rsplit('.').next().unwrap_or("").to_lowercase();
    match ext.as_str() {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript",
        "css" => "text/css",
        "json" => "application/json",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "ico" => "image/x-icon",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "ttf" => "font/ttf",
        "eot" => "application/vnd.ms-fontobject",
        "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decode_url_path_decodes_percent_encoded_segments() {
        let decoded = decode_url_path("assets/screenshots/%C3%A9cran%20final.png");
        assert_eq!(decoded, "assets/screenshots/écran final.png");
    }
}
