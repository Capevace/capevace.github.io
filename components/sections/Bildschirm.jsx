export default function BildschirmSection() {
	return (
		<section className="min-h-screen w-full bg-purple-800 text-white px-14 py-20 pt-32 relative clip-wave">
			<div className="absolute inset-0 bg-purple-900 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] bg-[url('/images/bildschirm-bg.jpg')]"></div>
			<h1 className="font-semibold text-3xl mb-2 flex items-center gap-4 relative px-10">
				Bildschirm
				<div className="flex items-center gap-2">
					<a
						href="/tags/open-source"
						className="tag tag-violet tag-subtle"
					>
						Open-Source
					</a>
					<a
						href="/tags/typescript"
						className="tag tag-violet tag-subtle"
					>
						TypeScript
					</a>
				</div>
			</h1>
			<div className="flex w-full relative gap-10">
				<div className="w-2/5 px-10">
					<h2 className="font-semibold text-2xl text-violet-300 mb-10">
						Opinionated JavaScript framework for building real-time
						dashboards
					</h2>
					<p className="text-lg mb-5">
						Lorem ipsum dolor sit amet, consectetur adipisicing
						elit, sed do eiusmod tempor incididunt ut labore et
						dolore magna aliqua. Ut enim ad minim veniam, quis
						nostrud exercitation ullamco laboris nisi ut aliquip ex
						ea commodo consequat. Duis aute irure dolor in
						reprehenderit in voluptate velit esse cillum dolore eu
						fugiat nulla pariatur. Excepteur sint occaecat cupidatat
						non proident, sunt in culpa qui officia deserunt mollit
						anim id est laborum.
					</p>
					<a className="btn btn-block btn-violet">Read more</a>
				</div>
				<div className="flex-1 overflow-visible pt-8">
					<img
						className="absolute transition duration-2500 ease-out"
						style={{ width: '700px' }}
						src="/images/bildschirm-screenshot.png"
					/>
				</div>
			</div>
		</section>
	);
}
