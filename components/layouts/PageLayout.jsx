import PageHeader from '@/components/headers/PageHeader';
import Footer from '@/components/Footer';
import { getTheme, ThemeContext } from '@/lib/colors';
import { useEffect } from 'react';

export default function PageLayout({
	meta,
	header,
	footer,
	footerInset,
	children
}) {
	const metadata = {
		color: 'teal',
		...meta
	};

	const color = metadata.color;
	const theme = getTheme(color);

	const HeaderComponent = !header ? (
		<PageHeader
			title={metadata.title}
			subtitle={metadata.subtitle}
			date={metadata.date}
		/>
	) : (
		header
	);

	const FooterComponent =
		footer === undefined ? <Footer footerInset={footerInset} /> : footer;

	return (
		<ThemeContext.Provider value={theme}>
			<div className={`flex flex-col flex-1 theme-${theme.color}`}>
				{HeaderComponent}

				<main className="flex-1">{children}</main>

				{FooterComponent}
			</div>
		</ThemeContext.Provider>
	);
}
