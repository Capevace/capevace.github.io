import '../styles/globals.css';
import { useEffect } from 'react';

function MyApp({ Component, pageProps }) {
  // useEffect(() => document.body.classList.remove('no-js'));

  return <Component {...pageProps} />
}

export default MyApp
