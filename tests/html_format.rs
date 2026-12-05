mod common;

use common::piccali;

#[test]
fn html_base_url_injected_in_index() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");

    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--base-url",
            "/docs/",
            "--input",
            "features/WarrantyAlert/*.feature",
        ])
        .assert()
        .success();

    let index_html = std::fs::read_to_string(output_dir.path().join("index.html"))
        .expect("index.html not found");

    assert!(
        index_html.contains("<base href=\"/docs/\" />"),
        "expected <base href=\"/docs/\" /> in index.html, got:\n{index_html}"
    );

    let not_found_html =
        std::fs::read_to_string(output_dir.path().join("404.html")).expect("404.html not found");

    assert!(
        not_found_html.contains("<base href=\"/docs/\" />"),
        "expected <base href=\"/docs/\" /> in 404.html, got:\n{not_found_html}"
    );
}

#[test]
fn html_lang_injected_in_index() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");

    piccali()
        .args([
            "--format",
            "html",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--lang",
            "fr",
            "--input",
            "features/WarrantyAlert/*.feature",
        ])
        .assert()
        .success();

    let index_html = std::fs::read_to_string(output_dir.path().join("index.html"))
        .expect("index.html not found");

    assert!(
        index_html.contains("lang=\"fr\""),
        "expected lang=\"fr\" in index.html, got:\n{index_html}"
    );
}

#[test]
fn html_without_lang_has_default_en() {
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

    let index_html = std::fs::read_to_string(output_dir.path().join("index.html"))
        .expect("index.html not found");

    assert!(
        index_html.contains("lang=\"en\""),
        "expected default lang=\"en\" in index.html without --lang"
    );
}

#[test]
fn self_contained_writes_one_file_with_everything_inlined() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");

    piccali()
        .args([
            "--format",
            "html",
            "--self-contained",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            "features/SearchByVin/*.feature",
        ])
        .assert()
        .success()
        .stdout(predicates::str::contains("Self-contained HTML written to"));

    let entries: Vec<String> = std::fs::read_dir(output_dir.path())
        .expect("failed to list output dir")
        .map(|entry| {
            entry
                .expect("failed to read entry")
                .file_name()
                .to_string_lossy()
                .into_owned()
        })
        .collect();
    assert_eq!(entries, ["index.html"], "expected exactly one output file");

    let index_html = std::fs::read_to_string(output_dir.path().join("index.html"))
        .expect("index.html not found");

    assert!(!index_html.contains("<base"), "<base> breaks file:// URLs");
    assert!(
        !index_html.contains("site.webmanifest"),
        "the PWA manifest points at files that are not written"
    );
    assert!(index_html.contains("href=\"data:image/svg+xml;base64,"));
    assert!(index_html.contains("id=\"piccali-data\""));
    assert!(index_html.contains("id=\"piccali-metadata\""));
    // Both fixture images (jpg + png) are inlined; no path is left to resolve.
    assert!(index_html.contains("data:image/jpeg;base64,"));
    assert!(index_html.contains("data:image/png;base64,"));
    assert!(
        !index_html.contains("/images/"),
        "expected no /images/ reference, got:\n{}",
        index_html
            .lines()
            .filter(|l| l.contains("/images/"))
            .collect::<Vec<_>>()
            .join("\n")
    );
}

#[test]
fn self_contained_escapes_closing_script_in_content() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let feature_dir = tempfile::tempdir().expect("failed to create temp dir");
    std::fs::write(
        feature_dir.path().join("escaping.feature"),
        "Feature: Escaping\n  Description with </script> inside.\n  Scenario: nothing\n    Given nothing\n",
    )
    .expect("failed to write feature");

    piccali()
        .current_dir(feature_dir.path())
        .args([
            "--format",
            "html",
            "--self-contained",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            "escaping.feature",
        ])
        .assert()
        .success();

    let index_html = std::fs::read_to_string(output_dir.path().join("index.html"))
        .expect("index.html not found");

    // A literal </script> in the data would end the inlined tag early.
    assert!(
        index_html.contains("\\u003c/script> inside"),
        "expected < to be JSON-escaped in inlined data"
    );
}

#[test]
fn self_contained_requires_html_format() {
    piccali()
        .args(["--self-contained", "--dry-run"])
        .assert()
        .failure()
        .stderr(predicates::str::contains(
            "--self-contained is only supported with --format html.",
        ));
}

#[test]
fn self_contained_conflicts_with_base_url_and_assets() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");
    let output = output_dir.path().to_str().unwrap();

    piccali()
        .args([
            "--format",
            "html",
            "--self-contained",
            "--base-url",
            "/docs/",
            "--output",
            output,
        ])
        .assert()
        .failure()
        .stderr(predicates::str::contains("cannot be used with"));

    piccali()
        .args([
            "--format",
            "html",
            "--self-contained",
            "--assets",
            "features/**/*",
            "--output",
            output,
        ])
        .assert()
        .failure()
        .stderr(predicates::str::contains("cannot be used with"));
}

#[test]
fn html_metadata_contains_cli_version() {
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

    let metadata_json = std::fs::read_to_string(output_dir.path().join("metadata.json"))
        .expect("metadata.json not found");
    let metadata: serde_json::Value = serde_json::from_str(&metadata_json).unwrap();

    assert_eq!(metadata["version"], env!("CARGO_PKG_VERSION"));
}

#[test]
fn html_disable_branding_omits_version_from_metadata() {
    let output_dir = tempfile::tempdir().expect("failed to create temp dir");

    piccali()
        .args([
            "--format",
            "html",
            "--disable-branding",
            "--output",
            output_dir.path().to_str().unwrap(),
            "--input",
            "features/WarrantyAlert/*.feature",
        ])
        .assert()
        .success();

    let metadata_json = std::fs::read_to_string(output_dir.path().join("metadata.json"))
        .expect("metadata.json not found");
    let metadata: serde_json::Value = serde_json::from_str(&metadata_json).unwrap();

    assert!(
        metadata.get("version").is_none(),
        "version must be absent with --disable-branding, got: {metadata}"
    );
}
