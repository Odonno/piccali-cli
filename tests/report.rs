mod common;

use common::piccali;
use predicates::prelude::*;

/// The example project's real Vitest report, copied into `tests/common/` so the test does not
/// depend on `examples/vitest/node_modules` being installed. It carries every shape the
/// parser must handle: a French dialect, rules, backgrounds, skipped scenarios and outlines,
/// a red outline row and a spec whose feature is not in `--input`.
const FIXTURE: &str = "tests/common/vitest.json";

fn write_report(output_dir: &std::path::Path, extra_args: &[&str]) -> serde_json::Value {
    // The fixture was recorded on another machine: swap its absolute root for the current directory
    // so `locate_frame` strips it wherever the tests run (CI's cwd differs from the recording one).
    let fixture = tempfile::NamedTempFile::new().unwrap();
    std::fs::write(
        fixture.path(),
        std::fs::read_to_string(FIXTURE).unwrap().replace(
            "/home/odonno/Work/GitHub/piccali-cli",
            &std::env::current_dir().unwrap().display().to_string(),
        ),
    )
    .unwrap();

    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.to_str().unwrap(),
            "--input",
            "features/{SearchByVin,SearchByDealer,Localization,WarrantyAlert}/*.feature",
            "--test-report",
            fixture.path().to_str().unwrap(),
        ])
        .args(extra_args)
        .assert()
        .success();

    serde_json::from_str(
        &std::fs::read_to_string(output_dir.join("report.json")).expect("report.json not written"),
    )
    .expect("report.json is not valid JSON")
}

#[test]
fn report_json_is_normalized_from_the_vitest_fixture() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let report = write_report(output_dir.path(), &[]);

    // Labels are only in metadata.json; the report itself is framework-neutral.
    assert!(report.get("runId").is_none());
    assert!(report.get("env").is_none());
    insta::assert_json_snapshot!("vitest_fixture", report);
}

#[test]
fn report_labels_land_in_report_and_metadata() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let report = write_report(
        output_dir.path(),
        &[
            "--test-report-run-id",
            "#2381",
            "--test-report-env",
            "vitest 3.2.4 · node 22",
        ],
    );
    assert_eq!(report["runId"], "#2381");
    assert_eq!(report["env"], "vitest 3.2.4 · node 22");

    let metadata: serde_json::Value = serde_json::from_str(
        &std::fs::read_to_string(output_dir.path().join("metadata.json"))
            .expect("metadata.json not written"),
    )
    .expect("metadata.json is not valid JSON");
    assert_eq!(
        metadata["testReport"],
        serde_json::json!({ "runId": "#2381", "env": "vitest 3.2.4 · node 22" })
    );
}

#[test]
fn metadata_has_no_test_report_without_the_flag() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            "features/WarrantyAlert/*.feature",
        ])
        .assert()
        .success();

    let metadata = std::fs::read_to_string(output_dir.path().join("metadata.json")).unwrap();
    assert!(!metadata.contains("testReport"));
    assert!(
        !output_dir.path().join("report.json").exists(),
        "report.json must not be written without --test-report"
    );
}

#[test]
fn self_contained_inlines_the_report() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    piccali()
        .args([
            "--format",
            "html",
            "--self-contained",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            "features/WarrantyAlert/*.feature",
            "--test-report",
            FIXTURE,
            "--test-report-run-id",
            "#7",
        ])
        .assert()
        .success();

    let index_html = std::fs::read_to_string(output_dir.path().join("index.html")).unwrap();
    assert!(index_html.contains("id=\"piccali-report\""));
    assert!(index_html.contains(r##""runId":"#7""##));
    // Inserted after data and metadata, before the app's module script.
    let data = index_html.find("id=\"piccali-data\"").unwrap();
    let meta = index_html.find("id=\"piccali-metadata\"").unwrap();
    let report = index_html.find("id=\"piccali-report\"").unwrap();
    let app = index_html.find("<script type=\"module\"").unwrap();
    assert!(data < meta && meta < report && report < app);
}

#[test]
fn report_is_rejected_for_json_and_markdown() {
    piccali()
        .args(["--format", "json", "--dry-run", "--test-report", FIXTURE])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "--test-report is not supported for the json formatter.",
        ));

    piccali()
        .args([
            "--format",
            "markdown",
            "--dry-run",
            "--test-report",
            FIXTURE,
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "--test-report is not supported for the markdown formatter.",
        ));
}

#[test]
fn missing_or_invalid_report_fails_before_writing() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--test-report",
            "tests/common/does-not-exist.json",
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "Failed to read test report tests/common/does-not-exist.json",
        ));
    assert!(
        !output_dir.path().join("index.html").exists(),
        "nothing must be written when the report cannot be read"
    );

    let bogus = tempfile::NamedTempFile::new().unwrap();
    std::fs::write(bogus.path(), "{\"not\":\"vitest\"}").unwrap();
    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--test-report",
            bogus.path().to_str().unwrap(),
        ])
        .assert()
        .failure()
        .stderr(predicate::str::contains("Invalid test report"))
        .stderr(predicate::str::contains("Not a Vitest JSON report"));
}

#[test]
fn run_id_and_env_require_a_report() {
    piccali()
        .args(["--test-report-run-id", "#1"])
        .assert()
        .failure()
        .stderr(predicate::str::contains(
            "the following required arguments were not provided",
        ));
}
