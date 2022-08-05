import BlogHeader from '@/components/headers/BlogHeader';
import { getColorClasses } from '@/lib/colors';

export default function BlogLayout({ meta, children }) {
	const color = meta.color ?? 'teal';
	const colorClass = getColorClasses(color).content;

	return (
		<>
			<BlogHeader 
				title={meta.title}
				subtitle={meta.subtitle}
				date={new Date(meta.date)}
				readingDuration={meta.timeToRead}
				color={color}
			/>

			<main className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-50 w-full px-14 py-20 relative">
				<div className="w-full h-[500px] absolute top-0 left-0 right-0 clip-wave bg-slate-50 dark:bg-slate-800"></div>
				<article className={`relative max-w-2xl mx-auto content ${colorClass}`}>
					{children}
				</article>
			</main>
		</>
	);
}
