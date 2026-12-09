//! Playwright JSON reporter → normalized E2E report for the viewer.
//!
//! Same contract as [`crate::report`]: the viewer never sees a framework's raw report. Playwright's
//! JSON nests `suites[]` — one per generated spec file → Feature → Rule → Scenario Outline — with
//! one `specs[]` entry per scenario (or outline row) and one `tests[]` entry per project, each
//! with `results[]` per retry. Joining back onto the parsed features goes through titles: the spec
//! `file` is the *generated* spec under `.features-gen/`, never the feature.
//!
//! Unlike the Vitest report, Background steps never appear (playwright-bdd runs them in a
//! `beforeEach` hook the reporter omits), so they come from piccali's own parse with an inferred
//! status. Attachments are scenario-level only.

use crate::models::{Document, Feature, Scenario};
use crate::parser::encode_url_path;
use crate::report::{Counts, Status, collect_features, split_step_title};
use color_eyre::eyre::{Result, WrapErr, bail};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

/// `metadata.json` marker: present iff `--e2e-report` was given. Its presence is what
/// makes the viewer show the E2E report navigation; both fields are optional.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct E2eReportMeta {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub run_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub env: Option<String>,
}

/// Normalized report written to `e2e-report.json`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    /// ISO-8601 timestamp of the run's start (`stats.startTime`).
    pub started_at: String,
    /// Scenario counts across the run (an outline counts once).
    pub totals: Counts,
    pub features: Vec<ReportFeature>,
    /// File-backed attachments to copy next to the JSON, served at `/e2e-report/{output_name}`.
    #[serde(skip)]
    pub attachments: Vec<AttachmentRef>,
}

/// A file-backed Playwright attachment, copied under the output like [`crate::parser::ImageRef`].
#[derive(Debug, Clone)]
pub struct AttachmentRef {
    /// Path as written in the report (absolute, into Playwright's `test-results/`).
    pub src_path: PathBuf,
    /// Collision-safe name under the `/e2e-report/` prefix.
    pub output_name: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportFeature {
    /// Name as written after the dialect's `Feature:` keyword; the join key onto `data.json`.
    pub name: String,
    /// Feature path derived from the generated spec (`SearchByDealer/Paging.feature`); the spec
    /// basename when the report does not follow playwright-bdd's layout.
    pub file: String,
    pub status: Status,
    pub counts: Counts,
    /// From piccali's own parse, so only when the feature is in `data.json`. Playwright never
    /// reports background steps: the status is inferred (see [`infer_background_status`]).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub background: Option<ReportBackground>,
    pub scenarios: Vec<ReportScenario>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportBackground {
    pub status: Status,
    pub steps: Vec<ReportStep>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportScenario {
    /// Name as written (an outline keeps its `<placeholders>`).
    pub name: String,
    /// Keyword in the feature's dialect when the scenario is in `data.json`; else `Scenario` / `Scenario Outline`.
    pub keyword: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rule: Option<String>,
    /// Merged over `runs`.
    pub status: Status,
    /// One per (Examples row × project); a plain scenario under a single project has one.
    pub runs: Vec<ReportRun>,
}

/// One execution of a scenario: an outline row under one project.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportRun {
    /// The scenario title with `<placeholders>` substituted by the row.
    pub title: String,
    /// Playwright project name; absent when the report has none.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub project: Option<String>,
    /// Status of the last retry (`flaky` ends on a pass).
    pub status: Status,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<f64>,
    /// The steps that ran, in order; those after a failure are absent.
    pub steps: Vec<ReportStep>,
    pub attachments: Vec<ReportAttachment>,
    /// The scenario-level error when no step failed (a Background failure); a failing step carries its own.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<ReportError>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportStep {
    /// 0-based position of the step in its block, as in `data.json`.
    pub index: usize,
    /// Keyword in the feature's dialect when the block is in `data.json`; else the report's first word.
    pub keyword: String,
    /// Step text from the report, `<placeholders>` substituted.
    pub text: String,
    pub status: Status,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<ReportError>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportAttachment {
    /// Playwright's attachment name (`video`, `screenshot`, a user's `attach` name).
    pub name: String,
    pub content_type: String,
    /// `/e2e-report/{file}` for a copied file-backed attachment; a `data:` URI for an in-memory one.
    pub url: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportError {
    /// The message without ANSI color escapes (its `Expected:` / `Received:` lines are repeated in their fields).
    pub message: String,
    /// `Expected:` line of an `expect` failure.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected: Option<String>,
    /// `Received:` line of an `expect` failure.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub received: Option<String>,
    /// First stack frame outside `node_modules`, path relative to the working directory (`src/steps/search.ts:41:11`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub location: Option<String>,
}

// ─── Playwright JSON ─────────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PlaywrightReport {
    suites: Vec<Suite>,
    #[serde(default)]
    stats: Stats,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Stats {
    #[serde(default)]
    start_time: Option<String>,
}

/// A describe block: the spec file, a Feature, a Rule or a Scenario Outline.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Suite {
    #[serde(default)]
    title: String,
    #[serde(default)]
    file: Option<String>,
    #[serde(default)]
    specs: Vec<Spec>,
    #[serde(default)]
    suites: Vec<Suite>,
}

/// A scenario, or one Examples row of an outline.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Spec {
    #[serde(default)]
    title: String,
    #[serde(default)]
    tests: Vec<Test>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Test {
    #[serde(default)]
    project_name: Option<String>,
    #[serde(default)]
    results: Vec<TestResult>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TestResult {
    #[serde(default)]
    status: String,
    #[serde(default)]
    duration: Option<f64>,
    #[serde(default)]
    steps: Vec<TestStep>,
    #[serde(default)]
    errors: Vec<TestError>,
    #[serde(default)]
    attachments: Vec<Attachment>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TestStep {
    #[serde(default)]
    title: String,
    #[serde(default)]
    duration: Option<f64>,
    #[serde(default)]
    error: Option<TestError>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TestError {
    #[serde(default)]
    message: String,
    #[serde(default)]
    stack: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Attachment {
    #[serde(default)]
    name: String,
    #[serde(default)]
    content_type: String,
    /// Path into Playwright's `test-results/` (wiped on every run): absolute as Playwright
    /// writes it, or relative to the report's folder in committed reports.
    #[serde(default)]
    path: Option<String>,
    /// base64 body of an in-memory attachment.
    #[serde(default)]
    body: Option<String>,
}

// ─── Normalization ───────────────────────────────────────────────────────────

/// Parses a Playwright JSON report into the normalized [`Report`], resolving each spec onto the
/// features of `document` by name so keywords come from the dialect and backgrounds can be emitted.
/// Report features that match no feature of the document are kept (the viewer shows them without a path).
/// File-backed attachment paths are absolute, or relative to `report_dir` (the folder holding
/// the report), so a report committed with its attachment files stays portable.
pub fn parse_playwright_report(
    json: &str,
    report_dir: Option<&Path>,
    document: &Document,
) -> Result<Report> {
    let raw: PlaywrightReport = serde_json::from_str(json)
        .wrap_err("Not a Playwright JSON report (expected `suites` and `stats`)")?;
    let features = collect_features(&document.folders);
    let mut namer = Namer::default();

    let mut report_features = Vec::new();
    for file in &raw.suites {
        for suite in &file.suites {
            report_features.push(build_feature(file, suite, &features, &mut namer));
        }
    }

    let totals = report_features
        .iter()
        .fold(Counts::default(), |t, f| Counts {
            passed: t.passed + f.counts.passed,
            failed: t.failed + f.counts.failed,
            skipped: t.skipped + f.counts.skipped,
        });

    // Attachment paths are absolute in Playwright's JSON; relative ones resolve against the
    // report's folder, so a report committed with its attachment files stays portable.
    for attachment in &mut namer.refs {
        attachment.src_path = attachment_src_path(report_dir, &attachment.src_path);
    }

    // Playwright wipes `test-results/` on every run: a dangling attachment is caught before anything is written.
    if let Some(missing) = namer.refs.iter().find(|a| !a.src_path.exists()) {
        bail!(
            "Attachment {} does not exist; the report is only valid next to the test-results/ folder of its run",
            missing.src_path.display()
        );
    }

    let started_at = raw
        .stats
        .start_time
        .filter(|s| s.parse::<jiff::Timestamp>().is_ok())
        .unwrap_or_else(|| jiff::Timestamp::now().to_string());

    Ok(Report {
        started_at,
        totals,
        features: report_features,
        attachments: namer.refs,
    })
}

/// A spec file's `suites[0]`: the Feature. Its own `specs` are plain scenarios; a child suite is a
/// Rule (whose specs and outline suites hang off it) or, without a Rule, a Scenario Outline.
fn build_feature(
    file: &Suite,
    suite: &Suite,
    features: &[&Feature],
    namer: &mut Namer,
) -> ReportFeature {
    let feature = features.iter().copied().find(|f| f.name == suite.title);
    let mut scenarios: Vec<ReportScenario> = suite
        .specs
        .iter()
        .map(|spec| {
            build_scenario(
                &spec.title,
                None,
                false,
                std::slice::from_ref(spec),
                feature,
                &suite.title,
                namer,
            )
        })
        .collect();
    for child in &suite.suites {
        match classify(child, feature) {
            RuleOr::Outline(name) => scenarios.push(build_scenario(
                name,
                None,
                true,
                &child.specs,
                feature,
                &suite.title,
                namer,
            )),
            RuleOr::Rule(rule) => {
                for spec in &child.specs {
                    scenarios.push(build_scenario(
                        &spec.title,
                        Some(rule),
                        false,
                        std::slice::from_ref(spec),
                        feature,
                        &suite.title,
                        namer,
                    ));
                }
                for outline in &child.suites {
                    scenarios.push(build_scenario(
                        &outline.title,
                        Some(rule),
                        true,
                        &outline.specs,
                        feature,
                        &suite.title,
                        namer,
                    ));
                }
            }
        }
    }

    let background_status = infer_background_status(&scenarios);
    let background = feature
        .and_then(|f| f.background.as_ref())
        .map(|bg| ReportBackground {
            status: background_status,
            steps: bg
                .steps
                .iter()
                .enumerate()
                .map(|(index, step)| ReportStep {
                    index,
                    keyword: step.keyword.trim().to_string(),
                    text: step.text.clone(),
                    status: background_status,
                    duration_ms: None,
                    error: None,
                })
                .collect(),
        });

    ReportFeature {
        name: suite.title.clone(),
        file: file
            .file
            .as_deref()
            .map(feature_path_from_spec)
            .unwrap_or_default(),
        status: scenarios
            .iter()
            .fold(Status::Passed, |s, sc| s.merge(sc.status)),
        counts: count_scenarios(&scenarios),
        background,
        scenarios,
    }
}

enum RuleOr<'a> {
    Rule(&'a str),
    Outline(&'a str),
}

/// A child suite of a Feature is a Rule when the feature says so; otherwise playwright-bdd only nests
/// outlines, so it is one. Without a matching feature, a `<placeholder>` in the title is the hint.
fn classify<'a>(child: &'a Suite, feature: Option<&Feature>) -> RuleOr<'a> {
    match feature {
        Some(f) if f.rules.iter().any(|r| r.name == child.title) => RuleOr::Rule(&child.title),
        Some(_) => RuleOr::Outline(&child.title),
        None if child.title.contains('<') => RuleOr::Outline(&child.title),
        None => RuleOr::Rule(&child.title),
    }
}

/// `specs` are the rows of an outline, or the single spec of a plain scenario.
fn build_scenario(
    name: &str,
    rule: Option<&str>,
    outline: bool,
    specs: &[Spec],
    feature: Option<&Feature>,
    feature_name: &str,
    namer: &mut Namer,
) -> ReportScenario {
    let block = feature.and_then(|f| find_scenario(f, rule, name));
    let mut runs = Vec::new();
    for spec in specs {
        let several_projects = spec.tests.len() > 1;
        for test in &spec.tests {
            runs.push(build_run(
                &spec.title,
                test,
                block,
                feature_name,
                several_projects,
                namer,
            ));
        }
    }
    ReportScenario {
        keyword: block
            .map(|b| b.keyword.trim().to_string())
            .unwrap_or_else(|| {
                if outline {
                    "Scenario Outline"
                } else {
                    "Scenario"
                }
                .to_string()
            }),
        status: runs.iter().fold(Status::Passed, |s, r| s.merge(r.status)),
        rule: rule.map(str::to_string),
        name: name.to_string(),
        runs,
    }
}

/// The feature's scenario (or outline) of that name in the rule's scope, when the feature is in `data.json`.
fn find_scenario<'a>(feature: &'a Feature, rule: Option<&str>, name: &str) -> Option<&'a Scenario> {
    let scenarios = match rule {
        Some(r) => &feature.rules.iter().find(|ru| ru.name == r)?.scenarios,
        None => &feature.scenarios,
    };
    scenarios.iter().find(|s| s.name == name)
}

/// The last retry of the test: `failed` / `timedOut` / `interrupted` are failures, `flaky` ends on a
/// pass, and a test that never got a result is skipped.
fn build_run(
    title: &str,
    test: &Test,
    block: Option<&Scenario>,
    feature_name: &str,
    several_projects: bool,
    namer: &mut Namer,
) -> ReportRun {
    let result = test.results.last();
    let steps: Vec<ReportStep> = result
        .into_iter()
        .flat_map(|r| r.steps.iter().enumerate())
        .map(|(index, step)| {
            let (report_keyword, text) = split_step_title(&step.title);
            ReportStep {
                index,
                keyword: block
                    .and_then(|b| b.steps.get(index))
                    .map(|s| s.keyword.trim().to_string())
                    .unwrap_or(report_keyword),
                text,
                status: if step.error.is_some() {
                    Status::Failed
                } else {
                    Status::Passed
                },
                duration_ms: step.duration,
                error: step.error.as_ref().map(ReportError::from),
            }
        })
        .collect();
    let mut attachments = Vec::new();
    for attachment in result.into_iter().flat_map(|r| r.attachments.iter()) {
        let url = match (&attachment.path, &attachment.body) {
            (Some(path), _) => {
                let ext = extension_for(&attachment.content_type, path);
                // The run title: an outline row's placeholders are filled.
                let output_name = namer.attachment(
                    feature_name,
                    title,
                    test.project_name.as_deref().filter(|_| several_projects),
                    &attachment.name,
                    &ext,
                );
                namer.refs.push(AttachmentRef {
                    src_path: PathBuf::from(path),
                    output_name: output_name.clone(),
                });
                format!("/e2e-report/{}", encode_url_path(&output_name))
            }
            (None, Some(body)) => format!("data:{};base64,{}", attachment.content_type, body),
            (None, None) => String::new(),
        };
        attachments.push(ReportAttachment {
            name: attachment.name.clone(),
            content_type: attachment.content_type.clone(),
            url,
        });
    }

    ReportRun {
        title: title.to_string(),
        project: test.project_name.clone(),
        status: result
            .map(|r| map_status(&r.status))
            .unwrap_or(Status::Skipped),
        duration_ms: result.and_then(|r| r.duration),
        error: result
            .and_then(|r| r.errors.first())
            .filter(|_| !steps.iter().any(|s| s.error.is_some()))
            .map(ReportError::from),
        steps,
        attachments,
    }
}

/// `passed` | `skipped` | anything else (`failed`, `timedOut`, `interrupted`) is a failure.
fn map_status(status: &str) -> Status {
    match status {
        "passed" => Status::Passed,
        "skipped" => Status::Skipped,
        _ => Status::Failed,
    }
}

fn count_scenarios(scenarios: &[ReportScenario]) -> Counts {
    scenarios.iter().fold(Counts::default(), |c, s| Counts {
        passed: c.passed + usize::from(s.status == Status::Passed),
        failed: c.failed + usize::from(s.status == Status::Failed),
        skipped: c.skipped + usize::from(s.status == Status::Skipped),
    })
}

/// Failed when a scenario failed without running any of its own steps (the hook threw), passed when
/// at least one scenario ran its steps, skipped otherwise.
fn infer_background_status(scenarios: &[ReportScenario]) -> Status {
    let mut any_ran = false;
    for run in scenarios.iter().flat_map(|s| s.runs.iter()) {
        if run.status == Status::Failed && run.steps.is_empty() {
            return Status::Failed;
        }
        any_ran |= !run.steps.is_empty();
    }
    if any_ran {
        Status::Passed
    } else {
        Status::Skipped
    }
}

impl From<&TestError> for ReportError {
    fn from(error: &TestError) -> Self {
        let message = strip_ansi(&error.message);
        ReportError {
            expected: line_value(&message, "Expected:"),
            received: line_value(&message, "Received:"),
            location: error.stack.as_deref().and_then(locate_frame),
            message,
        }
    }
}

/// `Expected: 5` → `5`: the first line starting with the label, trimmed.
fn line_value(message: &str, label: &str) -> Option<String> {
    message
        .lines()
        .map(str::trim_start)
        .find(|l| l.starts_with(label))
        .map(|l| l[label.len()..].trim().to_string())
}

/// Removes the SGR sequences (`ESC[2m`, `ESC[31m`…) Playwright puts in its messages.
fn strip_ansi(message: &str) -> String {
    static ANSI: OnceLock<Regex> = OnceLock::new();
    ANSI.get_or_init(|| Regex::new(r"\x1b\[[0-9;]*[A-Za-z]").expect("SGR regex"))
        .replace_all(message, "")
        .into_owned()
}

/// `at fn (/abs/file.ts:41:11)` of the first frame outside `node_modules`, path relative to the
/// working directory when it is inside it.
fn locate_frame(stack: &str) -> Option<String> {
    static FRAME: OnceLock<Regex> = OnceLock::new();
    let re = FRAME.get_or_init(|| {
        Regex::new(r"\bat\s+(?:[^(]*\()?((?:file://)?[^()\s]+?):(\d+):(\d+)\)?\s*$")
            .expect("frame regex")
    });
    let cwd = std::env::current_dir().ok()?;
    stack.lines().find_map(|line| {
        let caps = re.captures(line.trim_end())?;
        let raw = caps[1].trim_start_matches("file://");
        if raw.contains("node_modules") {
            return None;
        }
        let path = Path::new(raw);
        let rel = path.strip_prefix(&cwd).unwrap_or(path);
        Some(format!("{}:{}:{}", rel.display(), &caps[2], &caps[3]))
    })
}

/// `.features-gen/<project>/SearchByDealer/Paging.feature.spec.js` → `SearchByDealer/Paging.feature`.
/// The spec basename when the path does not follow playwright-bdd's layout.
fn feature_path_from_spec(file: &str) -> String {
    let normalized = file.replace('\\', "/");
    let basename = normalized
        .rsplit('/')
        .next()
        .unwrap_or(&normalized)
        .to_string();
    let Some((_gen, rest)) = normalized.split_once(".features-gen/") else {
        return basename;
    };
    // Skip the project segment; drop the generated spec's `.spec.<ext>` suffix.
    let Some((_project, path)) = rest.split_once('/') else {
        return basename;
    };
    match path.rfind(".spec.") {
        Some(i) => path[..i].to_string(),
        None => path.to_string(),
    }
}

/// File extension of an attachment: the content type's first known one, else the source path's, else `bin`.
fn extension_for(content_type: &str, path: &str) -> String {
    content_type
        .split_once('/')
        .and_then(|(top, sub)| mime_guess::get_extensions(top, sub))
        .and_then(|e| e.first())
        .map(|e| e.to_string())
        .or_else(|| {
            Path::new(path)
                .extension()
                .map(|e| e.to_string_lossy().into_owned())
        })
        .unwrap_or_else(|| "bin".to_string())
}

/// Collision-safe attachment names: `{feature}_{scenario}_[{project}_]{name}.{ext}`, `-2`/`-3`… on collision.
#[derive(Debug, Default)]
struct Namer {
    seen: HashSet<String>,
    refs: Vec<AttachmentRef>,
}

impl Namer {
    fn attachment(
        &mut self,
        feature: &str,
        scenario: &str,
        project: Option<&str>,
        name: &str,
        ext: &str,
    ) -> String {
        let mut parts = vec![slug(feature), slug(scenario)];
        if let Some(project) = project {
            parts.push(slug(project));
        }
        let stem = format!("{}_{}", parts.join("_"), slug(name));
        let mut candidate = format!("{stem}.{ext}");
        let mut n = 2;
        while !self.seen.insert(candidate.clone()) {
            candidate = format!("{stem}-{n}.{ext}");
            n += 1;
        }
        candidate
    }
}

/// Attachment paths are absolute in Playwright's JSON; relative ones resolve against the
/// report's folder, so a report committed with its attachment files stays portable.
fn attachment_src_path(report_dir: Option<&Path>, path: &Path) -> PathBuf {
    if path.is_absolute() {
        return path.to_path_buf();
    }
    match report_dir {
        Some(dir) if !dir.as_os_str().is_empty() => dir.join(path),
        _ => path.to_path_buf(),
    }
}

/// Non-alphanumerics → `-`, collapsed and trimmed; `unnamed` when nothing is left.
fn slug(text: &str) -> String {
    let slug = text
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join("-");
    if slug.is_empty() {
        "unnamed".to_string()
    } else {
        slug
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn feature_path_follows_the_generated_spec_layout() {
        assert_eq!(
            feature_path_from_spec(".features-gen/root/SearchByDealer/Paging.feature.spec.js"),
            "SearchByDealer/Paging.feature"
        );
        assert_eq!(
            feature_path_from_spec(
                "/abs/.features-gen/example/features/DealerSearch.feature.spec.ts"
            ),
            "features/DealerSearch.feature"
        );
        // Not playwright-bdd's layout: the spec basename.
        assert_eq!(
            feature_path_from_spec("e2e/paging.spec.js"),
            "paging.spec.js"
        );
    }

    #[test]
    fn attachment_extension_comes_from_the_content_type() {
        assert_eq!(extension_for("video/webm", "x/y.webm"), "webm");
        assert_eq!(
            extension_for("text/markdown", "z/error-context"),
            "markdown"
        );
        assert_eq!(extension_for("application/x-odd", "z/thing.odd"), "odd");
        assert_eq!(extension_for("application/x-odd", "z/thing"), "bin");
    }

    #[test]
    fn relative_attachment_paths_resolve_against_the_report_folder() {
        assert_eq!(
            attachment_src_path(
                Some(Path::new("examples/playwright/reports")),
                Path::new("attachments/run/video.webm"),
            ),
            PathBuf::from("examples/playwright/reports/attachments/run/video.webm"),
        );
        // Absolute paths pass through untouched.
        assert_eq!(
            attachment_src_path(
                Some(Path::new("reports")),
                Path::new("/tmp/test-results/a/video.webm"),
            ),
            PathBuf::from("/tmp/test-results/a/video.webm"),
        );
        assert_eq!(
            attachment_src_path(None, Path::new("attachments/run/video.webm")),
            PathBuf::from("attachments/run/video.webm"),
        );
    }

    #[test]
    fn status_mapping() {
        assert_eq!(map_status("passed"), Status::Passed);
        assert_eq!(map_status("skipped"), Status::Skipped);
        for s in ["failed", "timedOut", "interrupted", ""] {
            assert_eq!(map_status(s), Status::Failed, "{s}");
        }
    }

    #[test]
    fn error_is_stripped_and_split() {
        let error = TestError {
            message: "\u{1b}[2mexpect(\u{1b}[22m\u{1b}[31mlocator\u{1b}[39m).toHaveCount failed\n\nLocator: locator('#results tbody tr')\nExpected: \u{1b}[32m5\u{1b}[39m\nReceived: \u{1b}[31m0\u{1b}[39m\n\nCall log:\n  - waiting for locator".to_string(),
            stack: Some(
                "Error: expect(locator).toHaveCount failed\n    at /repo/examples/playwright/src/steps/paging.ts:41:11\n    at /repo/node_modules/playwright-bdd/dist/index.js:10:5"
                    .to_string(),
            ),
        };
        let error = ReportError::from(&error);
        assert!(!error.message.contains('\u{1b}'));
        assert_eq!(error.expected.as_deref(), Some("5"));
        assert_eq!(error.received.as_deref(), Some("0"));
        // The first frame outside node_modules (absolute here: /repo is not the working directory).
        assert_eq!(
            error.location.as_deref(),
            Some("/repo/examples/playwright/src/steps/paging.ts:41:11")
        );
    }

    #[test]
    fn attachment_names_are_readable_and_unique() {
        let mut namer = Namer::default();
        let a = namer.attachment(
            "Search results pagination",
            "Go to the next page",
            None,
            "video",
            "webm",
        );
        let b = namer.attachment(
            "Search results pagination",
            "Go to the next page",
            None,
            "video",
            "webm",
        );
        let c = namer.attachment(
            "Search results pagination",
            "See <n> items",
            Some("mobile"),
            "screenshot",
            "png",
        );
        assert_eq!(
            a,
            "Search-results-pagination_Go-to-the-next-page_video.webm"
        );
        assert_eq!(
            b,
            "Search-results-pagination_Go-to-the-next-page_video-2.webm"
        );
        assert_eq!(
            c,
            "Search-results-pagination_See-n-items_mobile_screenshot.png"
        );
        assert_eq!(slug("<>"), "unnamed");
    }
}
