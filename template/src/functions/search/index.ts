import MiniSearch from "minisearch";
import type { SearchDocument } from "@/types/search";

export type SearchIndex = {
	docs: SearchDocument[];
	engine: MiniSearch;
};

/** Shorter tokens get typos that are really prefixes (`a` → `an`), so no tolerance below this length. */
const FUZZY_MIN_LENGTH = 4;

export const createSearchIndex = (docs: SearchDocument[]): SearchIndex => {
	const engine = new MiniSearch({ fields: ["text"] });
	engine.addAll(docs);
	return { docs, engine };
};

/** Document ids by descending relevance: word prefixes on every token, one typo on tokens long enough, any token may match. */
export const searchEngine = (search: SearchIndex, query: string): string[] =>
	search.engine
		.search(query, {
			prefix: true,
			fuzzy: (term) => (term.length < FUZZY_MIN_LENGTH ? 0 : 1),
		})
		.map((hit) => hit.id);
