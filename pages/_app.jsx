import '../styles/prism.css';
import '../styles/globals.css';
import '../styles/theme.css';

function MyApp({ Component, pageProps }) {
	// useEffect(() => document.body.classList.remove('no-js'));

	return <Component {...pageProps} />;
}

export default MyApp;
