import PageHeader from '@/components/headers/PageHeader';
import Footer from '@/components/Footer';
import { getTheme, ThemeContext } from '@/lib/colors';

export default function PageLayout({
	meta,
	header,
	footer,
	footerInset,
	children,
}) {
	const metadata = {
		color: 'teal',
		...meta,
	};

	const color = metadata.color;
	const theme = getTheme(color);

	const HeaderComponent =
		header === undefined ? (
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
			{HeaderComponent}

			{children}

			{FooterComponent}
		</ThemeContext.Provider>
	);
}
