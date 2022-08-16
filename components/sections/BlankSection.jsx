export default function BlankSection({
	className,
	contentClassName,
	children
}) {
	return (
		<section
			className={`bg-slate-50 text-slate-800 dark:bg-slate-800 dark:text-slate-50 w-full px-6 md:px-14 pt-8 pb-20 md:pt-14 md:pb-32 relative ${className}`}
		>
			<div className="w-full h-[500px] absolute top-0 left-0 right-0 clip-wave bg-slate-50 dark:bg-slate-800"></div>

			<div className={`relative ${contentClassName}`}>{children}</div>
		</section>
	);
}
