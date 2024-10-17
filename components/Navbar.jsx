import useActiveRoute from '@/lib/hooks/use-active-route';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect } from 'react';

function NavLink({ href, className, activeClass, inactiveClass, children }) {
	const isActive = useActiveRoute(href);

	const linkClass = `
		${className ?? 'font-semibold transition duration-100 block text-no-wrap'}
		${
			isActive
				? activeClass ?? 'opacity-100'
				: inactiveClass ?? 'opacity-60 hover:opacity-90'
		}
	`;

	return (
        <Link href={href} className={linkClass}>
			{children}
		</Link>
    );
}

export default function Navbar() {
	return (
		<header className="w-full flex flex-col md:flex-row gap-4 justify-between items-center mb-14 relative">
			<NavLink
				href="/"
				className="block text-4xl font-bold"
				activeClass="opacity-100"
				inactiveClass="opacity-90 hover:opacity-100"
			>
				Mat_
			</NavLink>
			<nav className="flex gap-8 md:text-base">
				{/* <NavLink href="/about">About me</NavLink> */}
				<NavLink href="/projects">Projects</NavLink>
				{/* <NavLink href="/open-source">Open Source</NavLink> */}
				{/* <NavLink href="/music">Music</NavLink> */}
				{/* <NavLink href="/blog">Blog</NavLink> */}
			</nav>
		</header>
	);
}
