//! Argument validation for the default documentation pipeline.
//!
//! Subcommands (`check`, `fix`, `format`, `lsp`) bypass this entirely.

use color_eyre::eyre::{Result, bail};

use crate::cli::{Cli, Format};

/// Reject option combinations that the pipeline cannot honour before any file is read.
pub fn validate(cli: &Cli) -> Result<()> {
    // When a format is explicitly given, require --output or --dry-run
    if cli.format.is_some() && cli.output.is_none() && !cli.dry_run {
        bail!("either --output or --dry-run must be specified.");
    }

    // --assets is only supported for HTML output and the HTTP server
    if !cli.assets.is_empty() {
        match &cli.format {
            Some(Format::Json) => bail!("--assets is not supported for the json formatter."),
            Some(Format::Markdown) => {
                bail!("--assets is not supported for the markdown formatter.")
            }
            Some(Format::Html) | None => {}
        }
    }

    // --base-url is only supported for HTML output
    if cli.base_url.is_some() {
        match &cli.format {
            Some(Format::Html) => {}
            _ => bail!("--base-url is only supported with --format html."),
        }
    }

    // --lang is only supported for HTML output
    if cli.lang.is_some() {
        match &cli.format {
            Some(Format::Html) => {}
            _ => bail!("--lang is only supported with --format html."),
        }
    }

    // --self-contained is only supported for HTML output
    if cli.self_contained {
        match &cli.format {
            Some(Format::Html) => {}
            _ => bail!("--self-contained is only supported with --format html."),
        }

        // An E2E report's videos and screenshots stay files next to e2e-report.json.
        if cli.e2e_report.is_some() {
            bail!(
                "--self-contained is not supported with --e2e-report; use the folder output or the HTTP server."
            );
        }
    }

    // --disable-branding is only supported for HTML output and the HTTP server
    if cli.disable_branding {
        match &cli.format {
            Some(Format::Html) | None => {}
            Some(Format::Json) => {
                bail!("--disable-branding is not supported for the json formatter.")
            }
            Some(Format::Markdown) => {
                bail!("--disable-branding is not supported for the markdown formatter.")
            }
        }
    }

    // Validate that --tag-prefix and --tag-url-template are always paired
    if cli.tag_prefix.len() != cli.tag_url_template.len() {
        bail!(
            "--tag-prefix and --tag-url-template must be provided in pairs \
             (got {} prefix(es) and {} template(s)).",
            cli.tag_prefix.len(),
            cli.tag_url_template.len()
        );
    }

    Ok(())
}
