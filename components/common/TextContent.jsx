export default function TextContent({
	customContent = false,
	className,
	children
}) {
	const contentClass = customContent ? '' : `max-w-3xl content`;

	return (
		<div
			className={`relative w-full mx-auto min-h-[156px] ${contentClass} ${className}`}
		>
			{children}
		</div>
	);
}
