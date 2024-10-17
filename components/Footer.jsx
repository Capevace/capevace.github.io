import Link from 'next/link';

export default function Footer({ color, footerInset = -60 }) {
	const year = new Date().getFullYear();

	return (
        <footer
			className={`overflow-y-hidden w-full px-6 md:px-14 pt-24 pb-8 relative text-section drop-shadow-border`}
			style={{
				marginTop: footerInset ? `${footerInset}px` : undefined
			}}
		>
			<div
				className={`mt-8 w-full h-[500px] absolute top-0 left-0 right-0 clip-wave bg-section`}
			></div>
			<article
				className={`relative max-w-2xl flex justify-between mx-auto text-xs`}
			>
				<span className="font-semibold">© {year} Lukas Mateffy</span>
				<nav className="flex gap-2">
					<a
						href="https://github.com/capevace"
						className="font-semibold"
					>
						GitHub
					</a>
					<a
						href="https://twitter.com/capevace"
						className="font-semibold"
					>
						Twitter
					</a>
					<Link href="/meta/imprint" className="font-semibold">
						Imprint
					</Link>
				</nav>
			</article>
		</footer>
    );
}
