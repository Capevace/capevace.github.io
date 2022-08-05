export function formatDate(date) {
	const day = String(date.getDay()).padStart(2, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const year = String(date.getFullYear());

	return `${day}.${month}.${year}`;
}