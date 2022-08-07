import NextHead from 'next/head';

export default function Head({ title, useRawTitle = false }) {
	const siteTitle = useRawTitle ? title : `${title} – Lukas Mateffy`;
	return (
		<NextHead>
			<title>{siteTitle}</title>
		</NextHead>
	);
}
