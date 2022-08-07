import Head from '@/components/layouts/Head';
import Footer from '@/components/Footer';
import BlogHeader from '@/components/headers/BlogHeader';
import TextContent from '@/components/layouts/TextContent';

import { ThemeContext, getTheme } from '@/lib/colors';
import PageLayout from './PageLayout';

export default function BlogLayout({ meta, children }) {
	const color = meta.color ?? 'teal';
	const theme = getTheme(color);

	const header = (
		<BlogHeader
			title={meta.title}
			subtitle={meta.subtitle}
			date={meta.date ? new Date(meta.date) : null}
			readingDuration={meta.timeToRead}
		/>
	);

	return (
		<PageLayout meta={meta} header={header}>
			<Head title={meta.title + " – Mateffy's Blog"} useRawTitle />

			<TextContent>{children}</TextContent>
		</PageLayout>
	);
}
