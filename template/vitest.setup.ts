// Solid 2 dev diagnostics that only dependencies raise at their latest versions:
// @ui-sdk/solid creates its lazy owner from inside a render computation, and the link
// registry parts probe `isStatic(props, "as")` on the merged props `createLink` hands them.
// shortcut: app-code instances of these two codes are hidden in tests too, drop this filter
// once vercel-labs/ui and solidjs/solid ship the fixes.
const DEPENDENCY_SOLID_DIAGNOSTICS =
	/^\[(?:STRICT_READ_UNTRACKED|RUN_WITH_ANCESTOR_OWNER)\]/;

// Filtered per call, not with `onConsoleLog`: Vitest hands that hook whole stderr
// batches, so one diagnostic would drop or leak every line batched with it.
const warn = console.warn;
console.warn = (...args: unknown[]) => {
	if (
		typeof args[0] === "string" &&
		DEPENDENCY_SOLID_DIAGNOSTICS.test(args[0])
	) {
		return;
	}
	warn(...args);
};
