// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { loadJson } from "./loadJson";

describe("loadJson", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		document.head.innerHTML = "";
	});

	test("reads the inlined document instead of fetching", async () => {
		const script = document.createElement("script");
		script.id = "piccali-data";
		script.type = "application/json";
		script.textContent = '{"folders":[]}';
		document.head.append(script);
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		await expect(loadJson("piccali-data", "./data.json")).resolves.toEqual({
			folders: [],
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});

	test("fetches the file when nothing is inlined", async () => {
		const fetchMock = vi.fn().mockResolvedValue({
			json: async () => ({ ok: true }),
		});
		vi.stubGlobal("fetch", fetchMock);

		await expect(loadJson("piccali-data", "./data.json")).resolves.toEqual({
			ok: true,
		});
		expect(fetchMock).toHaveBeenCalledWith("./data.json");
	});
});
