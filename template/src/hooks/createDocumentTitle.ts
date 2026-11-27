import { useSelector } from "@tanstack/solid-store";
import { createEffect } from "solid-js";
import { metadataAtom } from "@/atoms/state";

export const createDocumentTitle = () => {
	const metadata = useSelector(metadataAtom);

	createEffect(() => {
		const title = metadata()?.title;
		if (title) {
			document.title = title;
		}
	});
};
