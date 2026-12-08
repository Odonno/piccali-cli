/** `just now` / `12m ago` / `3h ago` / `2d ago`; older than a week falls back to [`formatDate`]. */
export const formatRelative = (date: Date, now: Date = new Date()): string => {
	const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
	if (minutes < 1) return "just now";
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	return days < 7 ? `${days}d ago` : formatDate(date);
};

export const formatDate = (date: Date): string => {
	try {
		const day = date.toLocaleDateString("en-US", {
			day: "numeric",
			month: "short",
			year: "numeric",
		});
		const time = date.toLocaleTimeString("en-US", {
			hour: "2-digit",
			minute: "2-digit",
		});
		return `${day} · ${time}`;
	} catch {
		return date.toISOString();
	}
};
