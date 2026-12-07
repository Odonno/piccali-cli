use clap::{Parser, Subcommand, ValueEnum};
use globset::Glob;

/// Feature flags that can be enabled in the generated viewer via `--features`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, ValueEnum)]
pub enum FeatureFlag {
    /// Highlight regular scenarios that could join an existing Scenario Outline or be grouped into a new one.
    ScenarioOutlineImprovements,
}

/// Output format for generated documentation.
#[derive(Debug, Clone, ValueEnum)]
pub enum Format {
    Json,
    Html,
    /// Markdown (also accepted as "md")
    #[value(alias = "md")]
    Markdown,
}

/// Available subcommands. When omitted, the default behavior (generate documentation from feature files) applies.
#[derive(Debug, Subcommand)]
pub enum Command {
    /// Check feature files for silently-swallowed Gherkin mistakes:
    /// a typo'd keyword (e.g. `Senario:`) is legal description text, so it never fails parsing — the block just disappears from the docs.
    /// Reports misspelled keywords and steps swallowed into Feature/Rule descriptions, plus parse failures.
    /// Exits 1 if anything is found; writes nothing.
    Check {
        /// Feature files to check: a file, a directory, or a glob pattern.
        /// Defaults to the same glob as the default command: `**/*.feature`.
        #[arg(default_values_t = vec!["**/*.feature".to_string()])]
        paths: Vec<String>,
    },
    /// Fix scenario keywords in Gherkin feature files so they match the presence of Examples blocks (in the file's `# language:` dialect).
    /// All files are parsed first; if any fails to parse, nothing is written.
    Fix {
        /// Feature files to fix: a file, a directory, or a glob pattern.
        /// Defaults to the same glob as the default command: `**/*.feature`.
        #[arg(default_values_t = vec!["**/*.feature".to_string()])]
        paths: Vec<String>,

        /// Print the planned fixes without writing anything.
        #[arg(long)]
        dry_run: bool,
    },
    /// Format feature files to a consistent layout: indentation, blank lines and table alignment.
    /// Layout only — keywords, comments, descriptions and docstring contents are never modified.
    /// Readonly by default: prints a unified diff and exits non-zero when files need formatting.
    /// With --fix, files are rewritten in place (alias: --write).
    /// All files are parsed first; if any fails to parse, nothing is written.
    /// Style is read from .editorconfig ([*.feature]: indent_style, indent_size,
    /// piccali_table_cell_right_align_numeric_content); without one, 2-space indentation is used.
    Format {
        /// Feature files to format: a file, a directory, or a glob pattern.
        /// Defaults to the same glob as the default command: `**/*.feature`.
        #[arg(default_values_t = vec!["**/*.feature".to_string()])]
        paths: Vec<String>,

        /// Apply the formatting in place.
        #[arg(long, alias = "write", conflicts_with = "stdin_file_path")]
        fix: bool,

        /// Format stdin and print the result to stdout, for editor integration.
        /// The path names the buffer: it drives `.editorconfig` lookup and error messages, and is never read from or written to.
        #[arg(long, conflicts_with = "paths")]
        stdin_file_path: Option<String>,
    },
    /// Run the language server (LSP over stdio) for editor integration.
    /// Diagnostics from `check`, formatting from `format`, on the open buffers.
    Lsp,
}

/// Piccali CLI — generate living documentation from feature files.
#[derive(Parser, Debug)]
#[command(name = "piccali-cli", version, about)]
pub struct Cli {
    /// Glob pattern for input feature files.
    #[arg(short, long, default_value = "**/*.feature")]
    pub input: Glob,

    /// Output format to use. If omitted (along with --output and --dry-run),
    /// starts a local web server to browse the documentation interactively.
    #[arg(short, long)]
    pub format: Option<Format>,

    /// Path to the output file/folder.
    #[arg(short, long, conflicts_with = "dry_run")]
    pub output: Option<String>,

    /// Print formatted output to stdout instead of writing to a file.
    #[arg(long, conflicts_with = "output")]
    pub dry_run: bool,

    /// Title of the generated document.
    #[arg(short, long)]
    pub title: Option<String>,

    /// Port for the web server (only used when no formatter is specified).
    #[arg(short, long, default_value_t = 3000)]
    pub port: u16,

    /// Glob pattern for additional asset files to include in the output.
    /// Only supported with --format html or the built-in HTTP server.
    /// Files are served/copied with the glob base directory stripped
    /// (e.g. --assets "static/**/*" copies static/icons/logo.png as icons/logo.png).
    /// Can be specified multiple times to include assets from multiple patterns.
    #[arg(long)]
    pub assets: Vec<Glob>,

    /// Base URL to embed as a `<base href="...">` tag in the generated `index.html`.
    /// Only supported with --format html.
    #[arg(long)]
    pub base_url: Option<String>,

    /// Write one self-contained index.html (scripts, styles, fonts, data and images inlined) that can be opened directly from disk, without a web server.
    /// Only supported with --format html.
    #[arg(long, conflicts_with_all = ["base_url", "assets"])]
    pub self_contained: bool,

    /// Language code to set as the `lang` attribute on the `<html>` element
    /// (e.g. "en", "fr"). Only supported with --format html.
    #[arg(long)]
    pub lang: Option<String>,

    /// Tag prefix to match (e.g. "feat:"). Repeat for multiple prefixes.
    /// Each --tag-prefix must be paired with a corresponding --tag-url-template.
    #[arg(long, value_name = "PREFIX")]
    pub tag_prefix: Vec<String>,

    /// URL template for tagged links. Use {id} as placeholder for the part
    /// after the prefix (e.g. "https://jira.example.com/browse/{id}").
    /// Repeat to match each --tag-prefix in order.
    #[arg(long, value_name = "URL_TEMPLATE")]
    pub tag_url_template: Vec<String>,

    /// Feature flag to enable in the viewer
    /// (e.g. "scenario-outline-improvements"). Written to metadata.json.
    /// Repeat for multiple features. Off by default.
    #[arg(long, value_name = "FEATURE", value_enum)]
    pub features: Vec<FeatureFlag>,

    /// Hide the piccali-cli branding (repository link and version) in the viewer's sidebar.
    /// Only supported with --format html or the built-in HTTP server.
    #[arg(long)]
    pub disable_branding: bool,

    /// Path to a test report (Vitest JSON reporter, Jest-compatible) to show in the viewer's
    /// "Test report" section, next to the features it ran. Only supported with --format html
    /// or the built-in HTTP server.
    #[arg(long, value_name = "PATH")]
    pub test_report: Option<std::path::PathBuf>,

    /// Label of the test run shown in the viewer's sidebar (e.g. "#2381"). Requires --test-report.
    #[arg(long, value_name = "ID", requires = "test_report")]
    pub test_report_run_id: Option<String>,

    /// Environment of the test run shown on the report overview (e.g. "vitest 3.2.4 · node 22").
    /// Requires --test-report.
    #[arg(long, value_name = "TEXT", requires = "test_report")]
    pub test_report_env: Option<String>,

    /// Path to an E2E report (Playwright JSON reporter) to show in the viewer's "E2E report"
    /// section, next to the features it ran. Only supported with --format html (without
    /// --self-contained: videos and screenshots stay files) or the built-in HTTP server.
    #[arg(long, value_name = "PATH")]
    pub e2e_report: Option<std::path::PathBuf>,

    /// Label of the E2E run shown in the viewer's sidebar (e.g. "#482"). Requires --e2e-report.
    #[arg(long, value_name = "ID", requires = "e2e_report")]
    pub e2e_report_run_id: Option<String>,

    /// Environment of the E2E run shown on the report overview (e.g. "playwright 1.65 · chromium 131").
    /// Requires --e2e-report.
    #[arg(long, value_name = "TEXT", requires = "e2e_report")]
    pub e2e_report_env: Option<String>,

    /// Subcommand to run. When omitted, the default behavior (generate documentation) applies.
    #[command(subcommand)]
    pub command: Option<Command>,
}
