import { createAtom } from "@tanstack/store";
import { SIDEBAR_WIDTH_STORAGE_KEY } from "@/constants/storage/sidebar";
import { resizeSidebarWidth, SIDEBAR_DEFAULT_WIDTH } from "@/functions/sidebar";

export const sidebarOpenKeysAtom = createAtom<Record<string, boolean>>({
	"0": true,
});

const readStoredWidth = () => {
	const stored = Number(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
	return stored > 0 ? resizeSidebarWidth(stored, 0) : SIDEBAR_DEFAULT_WIDTH;
};

/** Sidebar width in px, persisted across reloads. */
export const sidebarWidthAtom = createAtom(readStoredWidth());

export const setSidebarWidth = (width: number) => {
	localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(width));
	sidebarWidthAtom.set(width);
};
