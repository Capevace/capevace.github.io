import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

export default function useActiveRoute(href) {
	const { asPath } = useRouter();

	const [isActive, setIsActive] = useState(asPath === href);

	useEffect(() => {
		setIsActive(asPath === href);
	}, [asPath, href]);

	return isActive;
}
