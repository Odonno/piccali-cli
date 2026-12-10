import fs from "node:fs";
import path from "node:path";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		tailwindcss(),
		tanstackRouter({
			target: "solid",
			autoCodeSplitting: true,
		}),
		solid(),
		// Remove the generated data.json from the build output —
		// it is produced at Cargo build time and should not be bundled as a static asset.
		{
			name: "exclude-data-json",
			closeBundle() {
				const outPath = path.resolve(import.meta.dirname, "dist", "data.json");
				if (fs.existsSync(outPath)) {
					fs.unlinkSync(outPath);
				}
			},
		},
		{
			name: "exclude-metadata-json",
			closeBundle() {
				const outPath = path.resolve(
					import.meta.dirname,
					"dist",
					"metadata.json",
				);
				if (fs.existsSync(outPath)) {
					fs.unlinkSync(outPath);
				}
			},
		},
	],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
	},
	base: "./",
	build: {
		rollupOptions: {
			output: {
				// vite 8.4 (rolldown 1.3) stopped splitting shared modules out of the entry chunk, which inlined Icons/@lucide/solid into index (+150 kB).
				// shortcut: only the icon vendor needs pinning; automatic splitting still handles routes/shared chunks.
				codeSplitting: {
					groups: [
						{ name: "Icon", test: /Icons\.tsx|@lucide\/solid/ },
						// ui-sdk core+solid into its own chunk: stays cached when app code changes
						{ name: "UiSdk", test: /@ui-sdk\// },
						{ name: "MiniSearch", test: /node_modules\/minisearch\// },
						// pin the core packages too: they only land here while nothing in src/ imports them directly
						{
							name: "TanStackRouter",
							test: /node_modules\/@tanstack\/(solid-router|router-core|history)\//,
						},
						{
							name: "TanStackHotkeys",
							test: /node_modules\/@tanstack\/(solid-hotkeys|hotkeys)\//,
						},
					],
				},
			},
		},
	},
});
