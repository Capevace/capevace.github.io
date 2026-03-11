import PlausibleProvider from "next-plausible";

import "../styles/prism.css";
import "../styles/globals.css";
import "../styles/theme.css";

function MyApp({ Component, pageProps }) {
	// useEffect(() => document.body.classList.remove('no-js'));

	// return <Component {...pageProps} />;
	return (
		<PlausibleProvider 
			domain="mateffy.me" 
			customDomain="https://plausible.claw.events"
			trackOutboundLinks 
			trackFileDownloads
			hash
		>
			<Component {...pageProps} />
		</PlausibleProvider>
	);
}

export default MyApp;
