import { type SearchIndex, searchEngine } from "@/functions/search/index";
import type { SearchDocument, SearchResult } from "@/types/search";

const MAX_RESULTS = 50;

/**
 * Engine hits by relevance first, then substring-only hits in file order: this
 * keeps in-word matches the engine cannot see (`gin` → "Login"). A leading "@"
 * searches tags only. Returns at most MAX_RESULTS results.
 */
export const searchData = (
	search: SearchIndex,
	rawQuery: string,
): SearchResult[] => {
	const query = rawQuery.trim().toLowerCase();
	if (!query) return [];

	const tagsOnly = query.startsWith("@");
	const term = tagsOnly ? query.slice(1) : query;
	const allowed = (doc: SearchDocument): boolean =>
		!tagsOnly || doc.kind === "tag";

	const seen = new Set<string>();
	const matched: SearchDocument[] = [];
	const add = (doc: SearchDocument | undefined): void => {
		if (doc && allowed(doc) && !seen.has(doc.id)) {
			seen.add(doc.id);
			matched.push(doc);
		}
	};

	for (const id of searchEngine(search, term)) {
		if (matched.length >= MAX_RESULTS) break;
		add(search.docs[Number(id)]);
	}
	if (matched.length < MAX_RESULTS) {
		for (const doc of search.docs) {
			if (matched.length >= MAX_RESULTS) break;
			if (doc.text.toLowerCase().includes(term)) add(doc);
		}
	}

	return matched.map(({ id, text, ...result }) => ({
		...result,
		matchText: text,
	}));
};
