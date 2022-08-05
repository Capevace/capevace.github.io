import Link from 'next/link';

export default function Navbar() {
	return (
		<header className="w-full flex justify-between items-center mb-14 relative">
			<Link href="/">
				<a className="block text-4xl font-bold">Mat_</a>
			</Link>
			<nav className="flex gap-4">
				<Link href="/software">Software</Link>
				<Link href="/open-source">Open Source</Link>
				<Link href="/music">Music</Link>
				<Link href="/blog">Blog</Link>
			</nav>
		</header>
	);
}