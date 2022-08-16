import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
	//  className={typeof window === undefined ? 'no-js' : ''}
	return (
		<Html lang="en">
			<Head>
				{/* <link
					rel="stylesheet"
					href="https://cdnjs.cloudflare.com/ajax/libs/prism/1.26.0/themes/prism-dark.min.css"
				/> */}
			</Head>
			<body className="flex flex-col bg-slate-50 overflow-x-hidden">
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
						`
					}}
				/>

				<Main />
				<NextScript />
			</body>
		</Html>
	);
}
