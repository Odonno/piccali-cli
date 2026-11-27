import { createAtom } from "@tanstack/store";

export const sidebarOpenKeysAtom = createAtom<Record<string, boolean>>({
	"0": true,
});
