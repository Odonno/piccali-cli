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
