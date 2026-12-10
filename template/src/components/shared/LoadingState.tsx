import { FileText, Layers } from "@lucide/solid";
import { For } from "solid-js";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

export const LoadingState = () => {
	return (
		<div class="flex h-svh w-full overflow-hidden">
			{/* Sidebar skeleton */}
			<aside class="hidden md:flex flex-col w-64 border-r bg-sidebar shrink-0">
				{/* Sidebar header */}
				<div class="flex items-center gap-2 px-4 py-3 border-b">
					<Layers class="size-4 text-muted-foreground" />
					<Skeleton class="h-4 w-24" />
				</div>

				{/* Sidebar feature list skeleton */}
				<div class="flex flex-col gap-1 p-3 flex-1 overflow-hidden">
					<div class="px-2 py-1 mb-1">
						<Skeleton class="h-3 w-16" />
					</div>
					<For keyed={false} each={Array.from({ length: 6 })}>
						{(_, index) => (
							<div class="flex items-center gap-2 px-2 py-1.5 rounded">
								<FileText class="size-4 text-muted-foreground shrink-0" />
								<Skeleton
									class="h-3.5"
									style={{ width: `${55 + (index % 3) * 18}%` }}
								/>
							</div>
						)}
					</For>
				</div>
			</aside>

			{/* Main content skeleton */}
			<div class="flex flex-col flex-1 min-w-0 overflow-hidden">
				{/* Header skeleton */}
				<header class="flex items-center gap-4 px-6 py-4 border-b shrink-0">
					<Skeleton class="h-7 w-48" />
					<Separator orientation="vertical" class="h-5" />
					<Skeleton class="h-4 w-56" />
				</header>

				{/* Content skeleton */}
				<main class="flex-1 overflow-auto p-6">
					<div class="max-w-3xl mx-auto flex flex-col gap-6">
						{/* Empty state indicator */}
						<div class="flex flex-col items-center justify-center gap-4 py-24 text-muted-foreground">
							<div class="relative">
								<div class="size-16 rounded-2xl bg-muted flex items-center justify-center">
									<Layers class="size-8 text-muted-foreground/50" />
								</div>
								{/* Animated pulse ring */}
								<span class="absolute inset-0 rounded-2xl animate-ping bg-primary/10" />
							</div>
							<div class="flex flex-col items-center gap-1.5">
								<p class="text-sm font-medium text-foreground">
									Loading features...
								</p>
								<p class="text-xs text-muted-foreground">
									Parsing Gherkin feature files
								</p>
							</div>
							<div class="flex gap-1.5 mt-2">
								<For keyed={false} each={Array.from({ length: 3 })}>
									{(_, index) => (
										<span
											class="size-1.5 rounded-full bg-primary/40 animate-bounce"
											style={{ "animation-delay": `${index * 150}ms` }}
										/>
									)}
								</For>
							</div>
						</div>

						{/* Skeleton cards below */}
						<For keyed={false} each={Array.from({ length: 3 })}>
							{() => (
								<div class="rounded-lg border bg-card p-5 flex flex-col gap-3">
									<div class="flex items-center gap-2">
										<Skeleton class="size-4 rounded" />
										<Skeleton class="h-4 w-40" />
										<Skeleton class="h-4 w-12 ml-auto rounded-full" />
									</div>
									<Skeleton class="h-3 w-full" />
									<Skeleton class="h-3 w-4/5" />
									<div class="flex gap-2 mt-1">
										<Skeleton class="h-5 w-16 rounded-full" />
										<Skeleton class="h-5 w-20 rounded-full" />
									</div>
								</div>
							)}
						</For>
					</div>
				</main>
			</div>
		</div>
	);
};
