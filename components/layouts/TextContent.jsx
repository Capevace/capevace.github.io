import { getColorClasses } from '@/lib/colors';
import useTheme from '@/lib/hooks/use-theme';

export default function TextContent({ customContent = false, children }) {
	const theme = useTheme();
	const contentClass = customContent
		? ''
		: `content ${theme.classes.content}`;

	return (
		<main className="bg-slate-50 text-slate-800 dark:bg-slate-800 dark:text-slate-50 w-full px-6 md:px-14 pt-8 pb-20 md:pt-14 md:pb-32 relative">
			<div className="w-full h-[500px] absolute top-0 left-0 right-0 clip-wave bg-slate-50 dark:bg-slate-800"></div>
			<article
				className={`relative max-w-2xl mx-auto min-h-[156px] ${contentClass}`}
			>
				{children}
			</article>
		</main>
	);
}
