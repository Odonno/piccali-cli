use rust_embed::RustEmbed;

/// Embeds all files from `template/dist/` at compile time.
#[derive(RustEmbed)]
#[folder = "template/dist/"]
pub struct FrontendAssets;

/// The viewer built as a single `index.html` (scripts, styles and fonts inlined) by `bun run build:inlined` into `template/dist-single/`, for `--format html --self-contained`.
/// Data, metadata and images are inlined by the CLI into this string.
pub const SELF_CONTAINED_INDEX: &str = include_str!("../template/dist-single/index.html");

/// Tab icon inlined into the single-file viewer.
pub const FAVICON_SVG: &[u8] = include_bytes!("../template/public/favicon.svg");
