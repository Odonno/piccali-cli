import path from "node:path";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Builds the viewer as ONE index.html (scripts, styles and fonts inlined) for `piccali-cli --format html --self-contained`.
// Data, metadata and images are inlined by the CLI into that file.
export default defineConfig({
	plugins: [
		tailwindcss(),
		tanstackRouter({
			target: "solid",
			autoCodeSplitting: true,
		}),
		solid(),
		viteSingleFile(),
	],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
	},
	base: "./",
	build: {
		outDir: "dist-single",
	},
});
