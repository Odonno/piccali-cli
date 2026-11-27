import { type Component, Index, Show } from "solid-js";
import { StepTextWithVars } from "@/components/StepTextWithVars";
import { TableCellValue } from "@/components/TableCellValue";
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
							<Index each={table().header}>
								{(col) => (
									<TableHead class="h-7 px-3 font-mono text-[11px] font-bold">
										{col()}
									</TableHead>
								)}
							</Index>
						</TableRow>
					</TableHeader>
					<TableBody>
						<Index each={table().rows}>
							{(row) => (
								<TableRow>
									<Index each={row()}>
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
									</Index>
								</TableRow>
							)}
						</Index>
					</TableBody>
				</Table>
			</div>
		)}
	</Show>
);
