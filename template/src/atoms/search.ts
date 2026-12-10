import { createAtom } from "@tanstack/store";
import { foldersAtom } from "@/atoms/state";
import { buildSearchDocuments } from "@/functions/search/documents";
import { createSearchIndex } from "@/functions/search/index";

export const searchQueryAtom = createAtom("");
export const searchIsOpenAtom = createAtom(false);
export const searchActiveIndexAtom = createAtom(0);
/** Bumped on every search selection: a page re-applies its `?scenario=` from it, since selecting the scenario that is already active changes no URL. */
export const searchSelectionAtom = createAtom(0);

/** Derived from the folder tree, so it rebuilds whenever the data does (in practice: once, on load). */
export const searchIndexAtom = createAtom(() =>
	createSearchIndex(buildSearchDocuments(foldersAtom.get())),
);
