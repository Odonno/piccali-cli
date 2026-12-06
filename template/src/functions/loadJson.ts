/**
 * Read a document inlined by `piccali-cli --format html --self-contained`
 * (`<script type="application/json" id="…">`), or fall back to the file served next to the app.
 * `optional` turns a non-OK response into `null`: only the report uses it, where a 404 means
 * "this project has no report", not an error.
 */
export async function loadJson(
	id: string,
	url: string,
	options?: { optional?: true },
): Promise<unknown> {
	const inlined = document.getElementById(id)?.textContent;
	if (inlined) {
		return JSON.parse(inlined);
	}
	const res = await fetch(url);
	if (options?.optional && !res.ok) {
		return null;
	}
	return res.json();
}
