import { Check } from "@lucide/solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { TableCellValue } from "@/components/cucumber/TableCellValue";
import { TagBadge } from "@/components/cucumber/TagBadge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { ExampleRowKey } from "@/functions/examples";
import { cn } from "@/lib/utils";
import type { Examples } from "@/schemas/data";

type ExamplesTableProps = {
	examples?: Examples[];
	/** Row previewed in the steps (see ScenarioCard). */
	selected: () => ExampleRowKey | undefined;
	onSelect: (key: ExampleRowKey | null) => void;
};

/** The Examples blocks of an outline: clicking a row previews its values in the steps; `#` stays sequential across blocks. */
export const ExamplesTable: Component<ExamplesTableProps> = (props) => (
	<For each={props.examples}>
		{(ex, examplesIndex) => {
			const priorRowCount = createMemo(
				() =>
					props.examples
						?.slice(0, examplesIndex())
						.reduce((acc, e) => acc + e.table.rows.length, 0) ?? 0,
			);

			return (
				<div class="flex flex-col gap-2">
					<div class="flex items-center gap-2">
						<span class="font-mono text-[11px] font-bold tracking-[0.5px] text-muted-foreground uppercase">
							{ex.keyword}
							{ex.name ? `: ${ex.name}` : ""}
						</span>
						<Show when={(ex.tags ?? []).length > 0}>
							<div class="flex flex-wrap gap-1">
								<For each={ex.tags}>
									{(tag) => <TagBadge tag={tag} small />}
								</For>
							</div>
						</Show>
					</div>
					<div class="overflow-x-auto rounded-[6px] border border-border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead class="h-7 w-5 px-3" />
									<TableHead class="h-7 w-5 px-3 text-center font-mono text-[11px] font-semibold text-muted-foreground">
										#
									</TableHead>
									<For each={ex.table.header}>
										{(col) => (
											<TableHead class="h-7 px-3 font-mono text-[11px] font-semibold text-muted-foreground">
												{col}
											</TableHead>
										)}
									</For>
								</TableRow>
							</TableHeader>
							<TableBody>
								<For each={ex.table.rows}>
									{(row, rowIndex) => {
										const key = (): ExampleRowKey =>
											`${examplesIndex()}-${rowIndex()}`;
										const isSelected = () => props.selected() === key();
										const toggle = () =>
											props.onSelect(isSelected() ? null : key());

										return (
											<TableRow
												tabindex={0}
												aria-selected={isSelected() ? "true" : "false"}
												data-selected={isSelected()}
												onClick={toggle}
												onKeyDown={(e) => {
													if (e.key === "Enter" || e.key === " ") {
														e.preventDefault();
														toggle();
													}
												}}
												class="cursor-pointer data-[selected=true]:bg-violet-600/10"
											>
												<TableCell class="py-1.5 px-3">
													<Show when={isSelected()}>
														<Check class="size-3 text-violet-600 dark:text-violet-400" />
													</Show>
												</TableCell>
												<TableCell class="py-1.5 px-3 text-center font-mono text-[11px] text-muted-foreground">
													{priorRowCount() + rowIndex() + 1}
												</TableCell>
												<For each={row}>
													{(cell) => (
														<TableCell class="py-1.5 px-3 font-mono text-[11px]">
															<span
																class={cn(
																	isSelected() &&
																		"font-bold text-violet-600 dark:text-violet-400",
																)}
															>
																<TableCellValue value={cell} />
															</span>
														</TableCell>
													)}
												</For>
											</TableRow>
										);
									}}
								</For>
							</TableBody>
						</Table>
					</div>
				</div>
			);
		}}
	</For>
);
