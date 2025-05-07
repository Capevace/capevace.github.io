import PlausibleProvider from "next-plausible";

import "../styles/prism.css";
import "../styles/globals.css";
import "../styles/theme.css";

function MyApp({ Component, pageProps }) {
	// useEffect(() => document.body.classList.remove('no-js'));

	// return <Component {...pageProps} />;
	return (
		<PlausibleProvider domain="mateffy.me" trackOutboundLinks customDomain="https://statistics.mateffy.me">
			<Component {...pageProps} />
		</PlausibleProvider>
	);
}

export default MyApp;
