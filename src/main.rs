use clap::Parser;
use cli::{Cli, Command, FeatureFlag, Format};
use color_eyre::eyre::{Result, WrapErr, bail, eyre};
use std::collections::HashMap;

mod assets;
mod check;
mod cli;
mod dialects;
mod e2e_report;
mod fix;
mod fmt;
mod format;
mod keywords;
mod lsp;
mod models;
mod parser;
mod report;
mod server;
mod validation;

fn main() -> Result<()> {
    color_eyre::install()?;
    run()?;

    Ok(())
}

/// Loads a report given with `flag` (`--test-report`, `--e2e-report`): HTML output and the HTTP
/// server only. `kind` names the report in error messages.
fn load_report<T>(
    flag: &str,
    kind: &str,
    path: &std::path::Path,
    format: &Option<Format>,
    parse: impl Fn(&str) -> Result<T>,
) -> Result<T> {
    match format {
        Some(Format::Html) | None => {}
        Some(Format::Json) => bail!("{flag} is not supported for the json formatter."),
        Some(Format::Markdown) => bail!("{flag} is not supported for the markdown formatter."),
    }
    let json = std::fs::read_to_string(path)
        .wrap_err_with(|| format!("Failed to read {kind} report {}", path.display()))?;
    parse(&json).wrap_err_with(|| format!("Invalid {kind} report {}", path.display()))
}

fn run() -> Result<()> {
    let cli = Cli::parse();

    // Subcommands bypass the default documentation pipeline entirely.
    match cli.command {
        Some(Command::Check { paths }) => return check::run(&paths),
        Some(Command::Fix { paths, dry_run }) => return fix::run(&paths, dry_run),
        Some(Command::Format {
            paths,
            fix,
            stdin_file_path,
        }) => return fmt::run(&paths, fix, stdin_file_path.as_deref()),
        Some(Command::Lsp) => return lsp::run(),
        None => {}
    }

    validation::validate(&cli)?;

    // Build the prefix → url_template map
    let tag_links: HashMap<String, String> = cli
        .tag_prefix
        .into_iter()
        .zip(cli.tag_url_template)
        .collect();

    // Discover feature files matching the glob pattern
    let feature_files = parser::discover_files(&cli.input);
    if feature_files.is_empty() {
        bail!(
            "No feature files found matching pattern: {}",
            cli.input.glob()
        );
    }

    // Parse all feature files, keeping the path alongside each feature
    let mut entries: Vec<(std::path::PathBuf, models::Feature)> = Vec::new();
    for path in feature_files {
        let feature = parser::parse_feature_file(&path, &tag_links)?;
        entries.push((path, feature));
    }

    // Discover additional asset files if --assets was provided.
    let asset_refs: Vec<parser::AssetRef> = cli
        .assets
        .iter()
        .flat_map(parser::discover_assets)
        .collect();

    // Collect local image references from all feature descriptions, then
    // rewrite the description strings to use the canonical `/images/` URL.
    // Image paths that match an asset from --assets are rewritten to `/assets/`.
    let image_refs = parser::collect_and_rewrite_images(&mut entries, &asset_refs);

    let folders = parser::build_folder_tree(entries);
    let document = models::Document { folders };

    // --test-report and --e2e-report are only supported for HTML output and the HTTP server
    let test_report = cli
        .test_report
        .as_ref()
        .map(|path| {
            load_report("--test-report", "test", path, &cli.format, |json| {
                report::parse_vitest_report(json, &document).map(|report| format::TestReport {
                    report,
                    run_id: cli.test_report_run_id.clone(),
                    env: cli.test_report_env.clone(),
                })
            })
        })
        .transpose()?;
    let e2e_report = cli
        .e2e_report
        .as_ref()
        .map(|path| {
            load_report("--e2e-report", "e2e", path, &cli.format, |json| {
                e2e_report::parse_playwright_report(json, path.parent(), &document).map(|report| {
                    format::E2eReport {
                        report,
                        run_id: cli.e2e_report_run_id.clone(),
                        env: cli.e2e_report_env.clone(),
                    }
                })
            })
        })
        .transpose()?;

    let default_title = "Cucumber docs";
    let title = cli.title.as_deref().unwrap_or(default_title);

    let features = format::MetadataFeatures {
        scenario_outline_improvements: cli
            .features
            .contains(&FeatureFlag::ScenarioOutlineImprovements),
    };
    // The viewer shows its branding footer only when a version is present.
    let version = (!cli.disable_branding).then_some(env!("CARGO_PKG_VERSION"));

    match cli.format {
        None => {
            server::serve(
                cli.port,
                document,
                title.to_string(),
                image_refs,
                asset_refs,
                server::ServerOptions {
                    features,
                    version: version.map(str::to_string),
                    test_report,
                    e2e_report,
                },
            )?;
        }
        Some(Format::Html) => {
            if cli.dry_run {
                bail!("--dry-run is not supported for the html formatter.");
            }
            let output_path = cli.output.as_deref().unwrap_or(".");
            let output_dir = std::path::Path::new(output_path);
            let options = format::HtmlOptions {
                base_url: cli.base_url.as_deref(),
                lang: cli.lang.as_deref(),
                features: &features,
                version,
                test_report: test_report.as_ref(),
                e2e_report: e2e_report.as_ref(),
            };
            if cli.self_contained {
                format::format_html_self_contained(
                    &document,
                    output_dir,
                    title,
                    &image_refs,
                    &options,
                )?;
                println!(
                    "Self-contained HTML written to {}",
                    output_dir.join("index.html").display()
                );
            } else {
                format::format_html(
                    &document,
                    output_dir,
                    title,
                    &image_refs,
                    &asset_refs,
                    &options,
                )?;
                println!("HTML site written to {output_path}");
            }
        }
        Some(Format::Markdown) => {
            if cli.dry_run {
                let output = format::format_markdown_dry_run(&document);
                println!("{output}");
            } else {
                let output_path_str = cli.output.as_deref().unwrap_or(".");
                let output_path = std::path::Path::new(output_path_str);

                if output_path.extension().is_some() {
                    // Output has a file extension → write single concatenated file
                    format::format_markdown_single_file(&document, title, output_path)?;
                    println!("Markdown written to {output_path_str}");
                } else {
                    // No extension → treat as directory, one file per feature
                    format::format_markdown(&document, output_path)?;
                    println!("Markdown files written to {output_path_str}");
                }
            }
        }
        Some(Format::Json) => {
            let output = format::format_json(&document)?;
            if cli.dry_run {
                println!("{output}");
            } else if let Some(ref output_path) = cli.output {
                std::fs::write(output_path, &output)
                    .map_err(|e| eyre!("Failed to write output to {output_path}: {e}"))?;
                println!("Written to {output_path}");
            }
        }
    }

    Ok(())
}
