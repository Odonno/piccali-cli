// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { EdgeResizer } from "./EdgeResizer";

afterEach(cleanup);

// jsdom has no pointer capture; the handle only needs the call to exist.
beforeAll(() => {
	HTMLElement.prototype.setPointerCapture ??= () => {};
});

const renderHandle = () => {
	const onResize = vi.fn();
	render(() => (
		<EdgeResizer
			side="right"
			width={256}
			min={192}
			max={480}
			step={16}
			onResize={onResize}
			onToggle={() => {}}
			label="Resize sidebar"
		/>
	));
	return {
		handle: screen.getByRole("separator", { name: "Resize sidebar" }),
		onResize,
	};
};

describe("EdgeResizer", () => {
	test("a drag proposes the start width plus the pointer travel so far", () => {
		const { handle, onResize } = renderHandle();
		fireEvent.pointerDown(handle, { clientX: 100 });
		fireEvent.pointerMove(handle, { clientX: 110 });
		fireEvent.pointerMove(handle, { clientX: 120 });
		fireEvent.pointerMove(handle, { clientX: 130 });
		expect(onResize.mock.calls.map(([width]) => width)).toEqual([
			266, 276, 286,
		]);
	});

	test("arrow keys step from the current width", () => {
		const { handle, onResize } = renderHandle();
		fireEvent.keyDown(handle, { key: "ArrowRight" });
		fireEvent.keyDown(handle, { key: "ArrowLeft" });
		expect(onResize.mock.calls.map(([width]) => width)).toEqual([272, 240]);
	});
});
