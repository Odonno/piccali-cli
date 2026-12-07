//! Vitest JSON reporter → normalized test report for the viewer.
//!
//! The viewer never sees a framework's raw report: this module turns Vitest's
//! (Jest-compatible) JSON into [`Report`], which `report.json` serializes as-is.
//! Joining a report back onto the parsed features goes through names, because the
//! report only knows the spec file path and the `Feature:` / `Scenario:` titles.

use crate::models::{Document, Feature, Scenario};
use color_eyre::eyre::{Result, WrapErr};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::Path;

/// `metadata.json` marker: present iff `--test-report` was given. Its presence is what
/// makes the viewer show the Test report navigation; both fields are optional.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TestReportMeta {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub run_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub env: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Status {
    Passed,
    Failed,
    Skipped,
}

impl Status {
    /// Merge the statuses of parts into the status of the whole: any failure fails, otherwise any skip skips.
    pub(crate) fn merge(self, other: Status) -> Status {
        match (self, other) {
            (Status::Failed, _) | (_, Status::Failed) => Status::Failed,
            (Status::Skipped, _) | (_, Status::Skipped) => Status::Skipped,
            _ => Status::Passed,
        }
    }
}

/// Normalized report written to `report.json`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    /// ISO-8601 timestamp of the run's start.
    pub started_at: String,
    /// Scenario counts across the run (an outline counts once).
    pub totals: Counts,
    pub features: Vec<ReportFeature>,
}

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Counts {
    pub passed: usize,
    pub failed: usize,
    pub skipped: usize,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportFeature {
    /// Name as written after the dialect's `Feature:` keyword; the join key onto `data.json`.
    pub name: String,
    /// File name of the spec that ran it (the report has no feature file path).
    pub file: String,
    pub status: Status,
    pub counts: Counts,
    pub scenarios: Vec<ReportScenario>,
}

/// One block of the report: a Scenario, a Scenario Outline (with its rows) or a Background.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportScenario {
    /// Name after the keyword; empty for a Background.
    pub name: String,
    /// Keyword as written in the feature's dialect (`Scenario`, `Plan du scénario`, `Background`, `Contexte`).
    pub keyword: String,
    /// Rule name when the block lives under a Rule.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rule: Option<String>,
    pub status: Status,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<f64>,
    pub steps: Vec<ReportStep>,
    /// One entry per Examples row of an outline; `None` for scenarios and backgrounds.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rows: Option<Vec<ReportRow>>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportRow {
    pub status: Status,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<f64>,
    /// Indexes into the parent's `steps`, in order. Shorter than the outline's step list when the row aborted.
    pub steps: Vec<usize>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportStep {
    /// 0-based position of the step in its block, as in `data.json`. An outline lists one entry
    /// per assertion (its rows flattened), so the same index repeats once per row.
    pub index: usize,
    /// Keyword as written (`Étant donné`, `And`, `Alors`…).
    pub keyword: String,
    /// Step text with `<placeholders>` substituted by the row's values.
    pub text: String,
    pub status: Status,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<ReportError>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportError {
    /// First line of the failure message (`AssertionError: expected …`).
    pub message: String,
    /// First stack frame inside the project, path relative to the working directory (`src/steps/x.ts:88:12`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub location: Option<String>,
}

// ─── Vitest (Jest-compatible) JSON ────────────────────────────────────────────

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct VitestReport {
    start_time: f64,
    test_results: Vec<VitestFile>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct VitestFile {
    /// Absolute path of the spec file.
    name: String,
    #[serde(default)]
    assertion_results: Vec<VitestAssertion>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct VitestAssertion {
    /// `["Feature: <name>", "Rule: <name>"?, "<Block keyword>: <name>"]`.
    #[serde(default)]
    ancestor_titles: Vec<String>,
    /// `<step keyword> <text>` with placeholders substituted.
    title: String,
    #[serde(default)]
    status: String,
    #[serde(default)]
    duration: Option<f64>,
    #[serde(default)]
    failure_messages: Vec<String>,
}

impl VitestAssertion {
    fn status(&self) -> Status {
        match self.status.as_str() {
            "passed" => Status::Passed,
            "failed" => Status::Failed,
            _ => Status::Skipped,
        }
    }

    fn error(&self) -> Option<ReportError> {
        let message = self.failure_messages.first()?;
        Some(ReportError {
            message: message
                .lines()
                .next()
                .unwrap_or_default()
                .trim()
                .to_string(),
            location: locate_frame(message),
        })
    }
}

/// `<keyword>: <name>` → (`keyword`, `name`). A keyword may span words (`Plan du scénario`);
/// a trailing `:` with no space (a Background) yields an empty name.
fn split_title(title: &str) -> (String, String) {
    match title.find(": ") {
        Some(i) => (
            title[..i].trim().to_string(),
            title[i + 2..].trim().to_string(),
        ),
        None => (
            title.trim_end_matches(':').trim().to_string(),
            String::new(),
        ),
    }
}

/// `at fn (/abs/or/file.ts:88:12)` of the first frame whose path is inside the working directory.
fn locate_frame(message: &str) -> Option<String> {
    let cwd = std::env::current_dir().ok()?;
    let re = Regex::new(r"\bat\s+[^(]+\((.+?):(\d+):(\d+)\)").ok()?;
    message.lines().find_map(|line| {
        let caps = re.captures(line)?;
        let path = Path::new(&caps[1]);
        let rel = path.strip_prefix(&cwd).unwrap_or(path);
        Some(format!(
            "{}:{}:{}",
            rel.display(),
            &caps[2],
            caps[3].trim_end_matches(')')
        ))
    })
}

/// Parses a Vitest JSON report into the normalized [`Report`], resolving each spec onto a
/// feature of `document` by name so outlines can be split into rows and steps into indexes.
pub fn parse_vitest_report(json: &str, document: &Document) -> Result<Report> {
    let raw: VitestReport = serde_json::from_str(json)
        .wrap_err("Not a Vitest JSON report (expected `startTime` and `testResults`)")?;
    let features = collect_features(&document.folders);

    let report_features: Vec<ReportFeature> = raw
        .test_results
        .iter()
        .filter_map(|file| build_feature(file, &features))
        .collect();

    let totals = report_features
        .iter()
        .fold(Counts::default(), |t, f| Counts {
            passed: t.passed + f.counts.passed,
            failed: t.failed + f.counts.failed,
            skipped: t.skipped + f.counts.skipped,
        });

    let started_at = jiff::Timestamp::from_millisecond(raw.start_time as i64)
        .map(|t| t.to_string())
        .unwrap_or_else(|_| jiff::Timestamp::now().to_string());

    Ok(Report {
        started_at,
        totals,
        features: report_features,
    })
}

/// Every feature of the document, depth-first, in folder order.
pub(crate) fn collect_features(folders: &[crate::models::FolderNode]) -> Vec<&Feature> {
    folders
        .iter()
        .flat_map(|f| f.features.iter().chain(collect_features(&f.folders)))
        .collect()
}

/// Groups assertions by their `ancestorTitles`, keeping the report's order.
fn group_by_block(assertions: &[VitestAssertion]) -> Vec<(Vec<String>, Vec<&VitestAssertion>)> {
    let mut order: Vec<Vec<String>> = Vec::new();
    let mut groups: BTreeMap<Vec<String>, Vec<&VitestAssertion>> = BTreeMap::new();
    for a in assertions {
        if !groups.contains_key(&a.ancestor_titles) {
            order.push(a.ancestor_titles.clone());
        }
        groups.entry(a.ancestor_titles.clone()).or_default().push(a);
    }
    order
        .into_iter()
        .map(|k| {
            let v = groups.remove(&k).unwrap_or_default();
            (k, v)
        })
        .collect()
}

fn build_feature(file: &VitestFile, features: &[&Feature]) -> Option<ReportFeature> {
    let blocks = group_by_block(&file.assertion_results);
    let feature_name = split_title(blocks.first()?.0.first()?).1;
    let feature = features.iter().copied().find(|f| f.name == feature_name);

    let scenarios: Vec<ReportScenario> = blocks
        .iter()
        .map(|(ancestors, assertions)| {
            let (keyword, name) =
                split_title(ancestors.last().map(String::as_str).unwrap_or_default());
            let rule = (ancestors.len() > 2)
                .then(|| ancestors.get(1))
                .flatten()
                .map(|t| split_title(t).1);
            let block = feature.and_then(|f| resolve_block(f, &keyword, &name, rule.as_deref()));
            build_scenario(&keyword, &name, rule, assertions, block)
        })
        .collect();

    let counts = count_scenarios(&scenarios);
    Some(ReportFeature {
        name: feature_name,
        file: Path::new(&file.name)
            .file_name()
            .map(|s| s.to_string_lossy().into_owned())
            .unwrap_or_else(|| file.name.clone()),
        status: scenarios
            .iter()
            .fold(Status::Passed, |s, sc| s.merge(sc.status)),
        counts,
        scenarios,
    })
}

fn count_scenarios(scenarios: &[ReportScenario]) -> Counts {
    scenarios.iter().fold(Counts::default(), |c, s| Counts {
        passed: c.passed + usize::from(s.status == Status::Passed),
        failed: c.failed + usize::from(s.status == Status::Failed),
        skipped: c.skipped + usize::from(s.status == Status::Skipped),
    })
}

/// What the feature file says about a block, when it is one of the two kinds that need it:
/// an outline (to split its rows) or a background (to fold its per-scenario repetitions).
enum Block<'a> {
    Outline(&'a Scenario),
    Background { step_count: usize },
}

fn resolve_block<'a>(
    feature: &'a Feature,
    keyword: &str,
    name: &str,
    rule: Option<&str>,
) -> Option<Block<'a>> {
    let rule_scope = match rule {
        Some(r) => Some(feature.rules.iter().find(|ru| ru.name == r)?),
        None => None,
    };
    let (background, scenarios): (Option<&crate::models::Background>, &[Scenario]) =
        match &rule_scope {
            Some(r) => (r.background.as_ref(), &r.scenarios),
            None => (feature.background.as_ref(), &feature.scenarios),
        };
    // A Background has no name; its keyword is the dialect's (`Background`, `Contexte`).
    if name.is_empty() {
        return background.map(|bg| Block::Background {
            step_count: bg.steps.len(),
        });
    }
    scenarios
        .iter()
        .find(|s| {
            s.name == name
                && s.keyword.trim().eq_ignore_ascii_case(keyword)
                && !s.examples.is_empty()
        })
        .map(Block::Outline)
}

fn build_scenario(
    keyword: &str,
    name: &str,
    rule: Option<String>,
    assertions: &[&VitestAssertion],
    block: Option<Block<'_>>,
) -> ReportScenario {
    // A Background runs before each scenario and the report records every run under one block:
    // fold the repetitions into one step each (index = position in the background), merging statuses.
    if let Some(Block::Background { step_count }) = block {
        return build_background(keyword, rule, assertions, step_count);
    }
    // Rows of an outline: each Examples row runs the outline's steps in order, so the row's
    // assertions are contiguous. A new row starts when the previous one is complete, or when
    // an aborted row (it stopped on a failed step) is followed by the first step's pattern again.
    let buckets: Vec<Vec<usize>> = match block {
        Some(Block::Outline(scenario)) => bucket_rows(scenario, assertions),
        _ => vec![(0..assertions.len()).collect()],
    };

    // `index` is the step's position in the block as `data.json` has it: for an outline, the
    // k-th assertion of every row is the k-th step. `steps` still lists one entry per assertion
    // (the rows flattened in order), which `rows[].steps` indexes into.
    let steps: Vec<ReportStep> = buckets
        .iter()
        .flat_map(|bucket| bucket.iter().enumerate())
        .filter_map(|(index, &a)| {
            let a = assertions.get(a)?;
            let (step_keyword, text) = split_step_title(&a.title);
            Some(ReportStep {
                index,
                keyword: step_keyword,
                text,
                status: a.status(),
                duration_ms: a.duration,
                error: a.error(),
            })
        })
        .collect();

    // `rows[].steps` index into the flattened `steps`.
    let rows = matches!(block, Some(Block::Outline(_))).then(|| {
        let mut offset = 0;
        buckets
            .iter()
            .map(|bucket| {
                let row = ReportRow {
                    status: bucket
                        .iter()
                        .fold(Status::Passed, |s, &i| s.merge(assertions[i].status())),
                    duration_ms: sum_duration(bucket.iter().map(|&i| assertions[i].duration)),
                    steps: (offset..offset + bucket.len()).collect(),
                };
                offset += bucket.len();
                row
            })
            .collect()
    });

    ReportScenario {
        name: name.to_string(),
        keyword: keyword.to_string(),
        rule,
        status: steps
            .iter()
            .fold(Status::Passed, |s, st| s.merge(st.status)),
        duration_ms: sum_duration(steps.iter().map(|s| s.duration_ms)),
        steps,
        rows,
    }
}

fn build_background(
    keyword: &str,
    rule: Option<String>,
    assertions: &[&VitestAssertion],
    step_count: usize,
) -> ReportScenario {
    let mut steps: Vec<Option<ReportStep>> = (0..step_count).map(|_| None).collect();
    for (run_position, a) in assertions.iter().enumerate() {
        let index = run_position % step_count;
        let (step_keyword, text) = split_step_title(&a.title);
        let step = ReportStep {
            index,
            keyword: step_keyword,
            text,
            status: a.status(),
            duration_ms: a.duration,
            error: a.error(),
        };
        steps[index] = Some(match steps[index].take() {
            None => step,
            // Keep the first failure (its message is the one to show), sum the durations.
            Some(prev) => ReportStep {
                status: prev.status.merge(step.status),
                duration_ms: match (prev.duration_ms, step.duration_ms) {
                    (Some(p), Some(s)) => Some(p + s),
                    (Some(p), None) | (None, Some(p)) => Some(p),
                    (None, None) => None,
                },
                error: prev.error.or(step.error),
                ..prev
            },
        });
    }
    ReportScenario {
        name: String::new(),
        keyword: keyword.to_string(),
        rule,
        status: steps
            .iter()
            .flatten()
            .fold(Status::Passed, |s, st| s.merge(st.status)),
        duration_ms: sum_duration(steps.iter().flatten().map(|s| s.duration_ms)),
        steps: steps.into_iter().flatten().collect(),
        rows: None,
    }
}

fn sum_duration(iter: impl Iterator<Item = Option<f64>>) -> Option<f64> {
    let mut total = 0.0;
    let mut any = false;
    for d in iter.flatten() {
        total += d;
        any = true;
    }
    any.then_some(total)
}

/// `<keyword> <text>` → (`keyword`, `text`). The keyword runs to the first space
/// (`Étant donné un véhi…` → `Étant donné` only through the dialect table; we keep the first word
/// otherwise, which is right for And/But/When/Then/Alors/Quand/Et and wrong only for multi-word
/// keywords not in the table).
pub(crate) fn split_step_title(title: &str) -> (String, String) {
    const MULTI_WORD: [&str; 6] = [
        "Étant donné",
        "Étant donnée",
        "Etant donné",
        "Etant donnée",
        "Given that",
        "Assuming",
    ];
    for kw in MULTI_WORD {
        if let Some(rest) = title.strip_prefix(kw)
            && (rest.starts_with(' ') || rest.is_empty())
        {
            return (kw.to_string(), rest.trim_start().to_string());
        }
    }
    match title.find(' ') {
        Some(i) => (title[..i].to_string(), title[i + 1..].to_string()),
        None => (title.to_string(), String::new()),
    }
}

/// Splits an outline's assertions into one bucket per Examples row (indexes into `assertions`).
/// Falls back to a single bucket when the assertions do not match the outline's step patterns.
fn bucket_rows(outline: &Scenario, assertions: &[&VitestAssertion]) -> Vec<Vec<usize>> {
    let n = outline.steps.len();
    let row_values: Vec<Vec<(String, String)>> = outline
        .examples
        .iter()
        .flat_map(|ex| {
            ex.table.rows.iter().map(move |row| {
                ex.table
                    .header
                    .iter()
                    .cloned()
                    .zip(row.iter().cloned())
                    .collect::<Vec<_>>()
            })
        })
        .collect();

    let matches_step = |row: &[(String, String)], step_index: usize, title: &str| -> bool {
        outline
            .steps
            .get(step_index)
            .map(|step| title == substitute(&format!("{} {}", step.keyword.trim(), step.text), row))
            .unwrap_or(false)
    };

    let mut buckets: Vec<Vec<usize>> = Vec::new();
    for (i, a) in assertions.iter().enumerate() {
        let start_new = match buckets.last().map(Vec::len) {
            None => true,
            // The current row has run all of the outline's steps: the next assertion is a new row.
            Some(len) if len >= n => true,
            // An aborted row stops early, so a new one is detected by its first step. The step's
            // pattern is compared against the row the bucket belongs to, when it is known.
            Some(len) if len > 0 => {
                let row_idx = buckets.len() - 1;
                row_values
                    .get(row_idx)
                    .is_none_or(|row| matches_step(row, 0, &a.title))
            }
            _ => false,
        };
        if start_new {
            buckets.push(vec![i]);
        } else {
            buckets.last_mut().expect("buckets is non-empty").push(i);
        }
    }

    // More buckets than rows: the pattern heuristic over-split (a step text equal to the first
    // step's). Regroup by the even chunk size when it divides, else keep one bucket.
    if !row_values.is_empty() && buckets.len() > row_values.len() {
        if assertions.len().is_multiple_of(row_values.len()) {
            let per = assertions.len() / row_values.len();
            return (0..row_values.len())
                .map(|r| (r * per..(r + 1) * per).collect())
                .collect();
        }
        return vec![(0..assertions.len()).collect()];
    }
    buckets
}

/// Replaces `<col>` placeholders with the row's values (first Examples table header wins on duplicates).
fn substitute(text: &str, row: &[(String, String)]) -> String {
    row.iter().fold(text.to_string(), |acc, (k, v)| {
        acc.replace(&format!("<{k}>"), v)
    })
}
