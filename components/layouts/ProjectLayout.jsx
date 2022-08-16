import Head from '@/components/layouts/Head';
import PageHeader from '@/components/headers/PageHeader';
import TextContent from '@/components/common/TextContent';
import PageLayout from '@/components/layouts/PageLayout';
import BlankSection from '@/components/sections/BlankSection';

export default function ProjectLayout({
	meta,
	header,
	beforeContent,
	afterContent,
	afterSection,
	children
}) {
	const metadata = {
		color: 'teal',
		...meta
	};

	return (
		<PageLayout meta={metadata} header={header}>
			<Head
				title={metadata.title + " – Lukas Mateffy's Projects"}
				useRawTitle
			/>

			<BlankSection>
				{beforeContent}
				<TextContent>{children}</TextContent>
				{afterContent}
			</BlankSection>

			{afterSection}
		</PageLayout>
	);
}
