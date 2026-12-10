import { useSelector } from "@tanstack/solid-store";
import { createMemo } from "solid-js";
import { e2eReportJoinAtom, reportJoinAtom } from "@/atoms/state";
import { type FeatureBaseUrl, isSameFeaturePath } from "@/functions/feature";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	featurePath: () => FeaturePath;
	base?: FeatureBaseUrl;
	featureIsAncestor: () => boolean;
};

export const useFeatureTreeReport = (props: Props) => {
	const reportJoin = useSelector(reportJoinAtom);
	const e2eJoin = useSelector(e2eReportJoinAtom);
	const reportFeature = createMemo(() => {
		const join =
			props.base === "/report/features"
				? reportJoin()
				: props.base === "/e2e/features"
					? e2eJoin()
					: [];
		return join.find(
			(j) => j.path && isSameFeaturePath(j.path, props.featurePath()),
		)?.report;
	});
	const e2eScenarios = createMemo(() =>
		props.base === "/e2e/features" && props.featureIsAncestor()
			? reportFeature()?.scenarios
			: undefined,
	);
	return { reportFeature, e2eScenarios };
};
