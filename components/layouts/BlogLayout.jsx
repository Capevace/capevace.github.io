import Head from '@/components/layouts/Head';
import BlogHeader from '@/components/headers/BlogHeader';
import TextContent from '@/components/common/TextContent';
import PageLayout from '@/components/layouts/PageLayout';
import BlankSection from '@/components/sections/BlankSection';

export default function BlogLayout({ meta, children }) {
	const metadata = {
		color: 'teal',
		...meta
	};

	const header = (
		<BlogHeader
			title={metadata.title}
			subtitle={metadata.subtitle}
			date={metadata.date ? new Date(metadata.date) : null}
			readingDuration={metadata.timeToRead}
		/>
	);

	return (
		<PageLayout meta={metadata} header={header}>
			<Head
				title={metadata.title + " – Lukas Mateffy's Blog"}
				useRawTitle
			/>

			<BlankSection>
				<TextContent>{children}</TextContent>
			</BlankSection>
		</PageLayout>
	);
}
