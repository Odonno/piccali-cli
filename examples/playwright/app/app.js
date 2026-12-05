// Fake dealer directory, loaded from GET /api/directory on every page load. The step definitions
// answer that request (Playwright `page.route`), so each scenario starts from the directory its
// Background seeded.
let directory = { companies: [], branches: {} };

let page = 1;

const $ = (selector) => document.querySelector(selector);
const state = { query: "", results: [], message: "" };

function search() {
	state.query = ($("#dealer-name").value || $("#vin").value).trim();
	// Searching "other" leaves the directory for the /other page (SearchByDealer/Other).
	if (state.query === "other") {
		location.assign("/other");
		return;
	}
	const matches = directory.companies.filter((company) =>
		company.name.toUpperCase().includes(state.query.toUpperCase()),
	);
	// Parent row first, then its branches, like the real directory.
	state.results = matches.flatMap((company) => [
		{ ...company, scope: "Parent" },
		...(directory.branches[company.name] ?? []).map((branch) => ({
			...branch,
			scope: "Branch",
		})),
	]);
	page = 1;
	render();
}

function render() {
	const size = Number($("#page-size").value);
	const rows = state.results.slice((page - 1) * size, page * size);
	$("#results tbody").replaceChildren(
		...rows.map((row) => {
			const tr = document.createElement("tr");
			for (const cell of [row.name, row.vin, row.scope]) {
				const td = document.createElement("td");
				td.textContent = cell ?? "";
				tr.append(td);
			}
			return tr;
		}),
	);
	$("#results").hidden = state.results.length === 0;
	$("#row-count").textContent = String(rows.length);
	$("#page-number").textContent = String(page);
	$("#empty").hidden = state.results.length !== 0;
	$("#message").textContent = state.message;
}

$("#search").addEventListener("click", search);
$("#page-size").addEventListener("change", render);
// Bug, on purpose: going to the next page empties the table, so "Go to the next page" is red.
$("#next-page").addEventListener("click", () => {
	state.results = [];
	render();
});
$("#reset").addEventListener("click", () => {
	$("#dealer-name").value = "";
	$("#vin").value = "";
	state.results = [];
	state.message = "";
	render();
});
$("#download").addEventListener("click", () => {
	state.message = "Export is not available yet.";
	render();
});
render();
fetch("/api/directory")
	.then((response) => response.json())
	.then((loaded) => {
		directory = loaded;
		render();
	});
