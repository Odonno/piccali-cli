export const SIDEBAR_MIN_WIDTH = 192;
export const SIDEBAR_MAX_WIDTH = 480;
export const SIDEBAR_RESIZE_STEP = 16;
/** 16rem, the default shipped by `ui/sidebar.tsx` (16px root font). */
export const SIDEBAR_DEFAULT_WIDTH = 256;

/** Width after a resize gesture, kept within the usable range. */
export const resizeSidebarWidth = (width: number, delta: number) =>
	Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width + delta));
