import useActiveRoute from "@/lib/hooks/use-active-route";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";

function NavLink({ href, className, activeClass, inactiveClass, children }) {
	const isActive = useActiveRoute(href);

	const linkClass = `
		${className ?? "font-semibold transition duration-100 block text-no-wrap"}
		${
			isActive
				? (activeClass ?? "opacity-100")
				: (inactiveClass ?? "opacity-75 hover:opacity-90")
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
		<header className="w-full flex px-5 flex-col sm:flex-row gap-4 justify-between items-center sm:items-center mb-14 relative">
			<NavLink
				href="/"
				className="block text-lg sm:text-xl lg:text-4xl font-bold"
				activeClass="opacity-100"
				inactiveClass="opacity-90 hover:opacity-100"
			>
				<div className="flex items-center">
					<span className="mt-1.5 lg:mt-2 font-mono text-sm sm:text-base lg:text-2xl mr-1 lg:mr-2 opacity-30">
						{"<"}
					</span>
					<span>Lukas Mateffy</span>
					<span className="mt-1.5 lg:mt-2 font-mono text-sm sm:text-base lg:text-2xl ml-0.5 lg:ml-1 opacity-30">
						{"/>"}
					</span>
				</div>
			</NavLink>
			<nav className="flex flex-row xs:flex-col text-center md:text-left md:flex-row gap-x-8 gap-y-4 text-xs md:text-base">
				{/* <NavLink href="/about">About me</NavLink> */}
				<NavLink href="/laravel-packages">Laravel Packages</NavLink>
				<NavLink href="/projects">Other Projects</NavLink>
				{/* <NavLink href="/cv">CV</NavLink> */}
				{/* <NavLink href="/open-source">Open Source</NavLink> */}
				{/* <NavLink href="/music">Music</NavLink> */}
				{/* <NavLink href="/blog">Blog</NavLink> */}
			</nav>
		</header>
	);
}
