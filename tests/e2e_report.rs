mod common;

use common::piccali;
use predicates::prelude::*;

/// A hand-written report in Playwright's JSON reporter shape (see `examples/playwright/README.md`):
/// a Feature with a green and a red scenario (step error with ANSI escapes, a video and an
/// error-context as files), an outline row under two projects and a flaky retry, a Rule, a
/// Background failure (failed with no steps), a timeout, a test that never ran, and a feature
/// outside `--input` with a base64 screenshot. File-backed attachments point at tiny siblings.
const FIXTURE: &str = "tests/common/playwright.json";
const INPUT: &str = "features/SearchByDealer/*.feature";

fn write_report(output_dir: &std::path::Path, extra_args: &[&str]) -> serde_json::Value {
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.to_str().unwrap(),
            "--input",
            INPUT,
            "--e2e-report",
            FIXTURE,
        ])
        .args(extra_args)
        .assert()
        .success();

    read_json(output_dir, "e2e-report.json")
}

fn read_json(output_dir: &std::path::Path, file: &str) -> serde_json::Value {
    serde_json::from_str(
        &std::fs::read_to_string(output_dir.join(file))
            .unwrap_or_else(|_| panic!("{file} not written")),
    )
    .expect("{file} is not valid JSON")
}

#[test]
fn e2e_report_json_is_normalized_from_the_playwright_fixture() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let report = write_report(output_dir.path(), &[]);

    // Labels are only in metadata.json; the report itself is framework-neutral.
    assert!(report.get("runId").is_none());
    assert!(report.get("env").is_none());
    insta::assert_json_snapshot!("playwright_fixture", report);
}

#[test]
fn file_backed_attachments_are_copied_next_to_the_json() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let report = write_report(output_dir.path(), &[]);
    let dir = output_dir.path().join("e2e-report");

    // Readable, collision-safe names; the two projects of the same row both get their screenshot.
    let copied: Vec<String> = std::fs::read_dir(&dir)
        .expect("e2e-report/ not written")
        .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
        .collect();
    assert!(
        copied.contains(&"Search-results-pagination_Go-to-the-next-page_video.webm".to_string())
    );
    assert!(copied.contains(&"Search-results-pagination_I-change-the-number-of-results-to-see-5-items-per-page_chromium_screenshot.png".to_string()));
    assert!(copied.contains(&"Search-results-pagination_I-change-the-number-of-results-to-see-5-items-per-page_mobile_screenshot.png".to_string()));
    assert_eq!(
        std::fs::read(dir.join("Search-results-pagination_Go-to-the-next-page_video.webm"))
            .unwrap(),
        std::fs::read("tests/common/playwright/video.webm").unwrap()
    );

    // The JSON points at the copies; the base64 body stays a data URI.
    let urls: Vec<String> = report["features"]
        .as_array()
        .unwrap()
        .iter()
        .flat_map(|f| f["scenarios"].as_array().unwrap())
        .flat_map(|s| s["runs"].as_array().unwrap())
        .flat_map(|r| r["attachments"].as_array().unwrap())
        .map(|a| a["url"].as_str().unwrap().to_string())
        .collect();
    assert!(urls.contains(
        &"/e2e-report/Search-results-pagination_Go-to-the-next-page_video.webm".to_string()
    ));
    assert!(
        urls.contains(
            &"/e2e-report/Search-results-pagination_Go-to-the-next-page_error-context.markdown"
                .to_string()
        )
    );
    assert!(urls.iter().any(|u| u.starts_with("data:image/png;base64,")));
}

#[test]
fn e2e_report_labels_land_in_report_and_metadata() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let report = write_report(
        output_dir.path(),
        &[
            "--e2e-report-run-id",
            "#482",
            "--e2e-report-env",
            "playwright 1.65.2 · chromium 131",
        ],
    );
    assert_eq!(report["runId"], "#482");
    assert_eq!(report["env"], "playwright 1.65.2 · chromium 131");

    let metadata = read_json(output_dir.path(), "metadata.json");
    assert_eq!(
        metadata["e2eReport"],
        serde_json::json!({ "runId": "#482", "env": "playwright 1.65.2 · chromium 131" })
    );
}

#[test]
fn metadata_has_no_e2e_report_without_the_flag() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            INPUT,
        ])
        .assert()
        .success();

    let metadata = std::fs::read_to_string(output_dir.path().join("metadata.json")).unwrap();
    assert!(!metadata.contains("e2eReport"));
    assert!(
        !output_dir.path().join("e2e-report.json").exists(),
        "e2e-report.json must not be written without --e2e-report"
    );
}

#[test]
fn test_and_e2e_reports_coexist() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            INPUT,
            "--test-report",
            "tests/common/vitest.json",
            "--e2e-report",
            FIXTURE,
        ])
        .assert()
        .success();

    let metadata = read_json(output_dir.path(), "metadata.json");
    assert!(metadata["testReport"].is_object());
    assert!(metadata["e2eReport"].is_object());
    assert!(output_dir.path().join("report.json").exists());
    assert!(output_dir.path().join("e2e-report.json").exists());
}

#[test]
fn e2e_report_is_rejected_for_json_and_markdown() {
    piccali()
        .args(["--format", "json", "--dry-run", "--e2e-report", FIXTURE])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "--e2e-report is not supported for the json formatter.",
        ));

    piccali()
        .args(["--format", "markdown", "--dry-run", "--e2e-report", FIXTURE])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "--e2e-report is not supported for the markdown formatter.",
        ));
}

#[test]
fn self_contained_is_rejected_with_an_e2e_report() {
    piccali()
        .args([
            "--format",
            "html",
            "--self-contained",
            "--output",
            tempfile::tempdir().unwrap().path().to_str().unwrap(),
            "--input",
            INPUT,
            "--e2e-report",
            FIXTURE,
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "--self-contained is not supported with --e2e-report",
        ));
}

#[test]
fn missing_or_invalid_e2e_report_fails_before_writing() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--e2e-report",
            "tests/common/does-not-exist.json",
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "Failed to read e2e report tests/common/does-not-exist.json",
        ));
    assert!(
        !output_dir.path().join("index.html").exists(),
        "nothing must be written when the report cannot be read"
    );

    let bogus = tempfile::NamedTempFile::new().unwrap();
    std::fs::write(bogus.path(), "{\"not\":\"playwright\"}").unwrap();
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--e2e-report",
            bogus.path().to_str().unwrap(),
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains("Invalid e2e report"))
        .stderr(predicate::str::contains("Not a Playwright JSON report"));
}

#[test]
fn dangling_attachment_fails_before_writing() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let report = tempfile::NamedTempFile::new().unwrap();
    std::fs::write(
        report.path(),
        r#"{"suites":[{"file":"x.spec.js","suites":[{"title":"F","suites":[],"specs":[{"title":"S","tests":[{"projectName":"root","results":[{"status":"failed","attachments":[{"name":"video","contentType":"video/webm","path":"tests-common/wiped/video.webm"}]}]}]}]}]}]}"#,
    )
    .unwrap();
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            INPUT,
            "--e2e-report",
            report.path().to_str().unwrap(),
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            // The path resolved against the report's folder (its temp dir here).
            "tests-common/wiped/video.webm does not exist",
        ));
    assert!(!output_dir.path().join("index.html").exists());
}

#[test]
fn e2e_report_run_id_and_env_require_a_report() {
    piccali()
        .args(["--e2e-report-run-id", "#1"])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "the following required arguments were not provided",
        ));
}
