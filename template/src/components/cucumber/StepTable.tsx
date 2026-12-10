import { type Component, For, Show } from "solid-js";
import { StepTextWithVars } from "@/components/cucumber/StepTextWithVars";
import { TableCellValue } from "@/components/cucumber/TableCellValue";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Step } from "@/schemas/data";

/** Renders a step table (data table attached to a step). */
export const StepTable: Component<{
	step: Step;
	vars?: Record<string, string> | null;
}> = (props) => (
	<Show when={props.step.table}>
		{(table) => (
			<div class="col-start-2 overflow-x-auto rounded-md border text-xs">
				<Table>
					<TableHeader>
						<TableRow>
							<For keyed={false} each={table().header}>
								{(col) => (
									<TableHead class="h-7 px-3 font-mono text-[11px] font-bold">
										{col()}
									</TableHead>
								)}
							</For>
						</TableRow>
					</TableHeader>
					<TableBody>
						<For keyed={false} each={table().rows}>
							{(row) => (
								<TableRow>
									<For keyed={false} each={row()}>
										{(cell) => (
											<TableCell class="py-1.5 px-3 font-mono text-[11px]">
												<Show
													when={
														props.vars &&
														cell().startsWith("<") &&
														cell().endsWith(">")
													}
													fallback={<TableCellValue value={cell()} />}
												>
													<StepTextWithVars
														text={cell()}
														vars={props.vars ?? null}
													/>
												</Show>
											</TableCell>
										)}
									</For>
								</TableRow>
							)}
						</For>
					</TableBody>
				</Table>
			</div>
		)}
	</Show>
);
