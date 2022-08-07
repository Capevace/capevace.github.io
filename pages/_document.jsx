import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
	//  className={typeof window === undefined ? 'no-js' : ''}
	return (
		<Html>
			<Head></Head>
			<body className="flex flex-col bg-slate-50">
				<noscript
					dangerouslySetInnerHTML={{
						__html: `
							<style type="text/css">
								.js-disabled .no-js\:hidden {
									display: none;
								}

								.js-disabled .no-js\:opacity-0 {
									opacity: 0;
								}
							</style>
						`,
					}}
				/>

				<Main />
				<NextScript />
			</body>
		</Html>
	);
}
