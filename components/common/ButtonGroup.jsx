export default function ButtonGroup({
	fullWidth = false,
	className,
	children
}) {
	return (
		<div
			className={`flex flex-col space-y-3 md:flex-row md:space-y-0 md:space-x-3 ${
				fullWidth ? 'w-full' : ''
			} ${className}`}
		>
			{children}
		</div>
	);
}
