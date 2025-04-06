import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
	//  className={typeof window === undefined ? 'no-js' : ''}
	return (
		<Html lang="en">
			<Head>
				<link rel="preconnect" href="https://fonts.bunny.net" />
				<link
					href="https://fonts.bunny.net/css?family=caveat:400|open-sans:400,500,600,700"
					rel="stylesheet"
				/>
				<script
					defer
					data-domain="mateffy.me"
					src="https://plausible.io/js/script.hash.outbound-links.js"
				></script>
				<script>
					window.plausible = window.plausible || function(){" "}
					{(window.plausible.q = window.plausible.q || []).push(
						arguments,
					)}
				</script>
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
						`,
					}}
				/>

				<Main />
				<NextScript />
			</body>
		</Html>
	);
}
