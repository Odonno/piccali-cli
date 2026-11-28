/**
 * Read a document inlined by `piccali-cli --format html --self-contained`
 * (`<script type="application/json" id="…">`), or fall back to the file served next to the app.
 */
export async function loadJson(id: string, url: string): Promise<unknown> {
	const inlined = document.getElementById(id)?.textContent;
	if (inlined) {
		return JSON.parse(inlined);
	}
	const res = await fetch(url);
	return res.json();
}
