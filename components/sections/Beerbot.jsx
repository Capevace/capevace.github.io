import Section from '@/components/Section';

export default function BeerbotSection() {
	return (
		<Section
			color="red"
			className="min-h-screen px-14 py-20 pt-32 relative clip-wave"
		>
			<h1 className="font-semibold text-3xl mb-2 flex items-center gap-4 relative px-10">
				Beerbot 9000
				<div className="flex items-center gap-2">
					<a
						href="/tags/open-source"
						className="tag tag-red tag-subtle"
					>
						Robotics
					</a>
					<a
						href="/tags/typescript"
						className="tag tag-red tag-subtle"
					>
						UR5e
					</a>
				</div>
			</h1>
			<div className="flex w-full relative gap-10 h-full">
				<div className="w-2/5 px-10 flex flex-col h-full">
					<h2 className="font-semibold text-2xl text-red-300 mb-10">
						Autonomous beer-opening robot
					</h2>
					<p className="text-lg mb-5 flex-1">
						Lorem ipsum dolor sit amet, consectetur adipisicing
						elit, sed do eiusmod tempor incididunt ut labore et
						dolore magna aliqua. Ut enim ad minim veniam, quis
						nostrud exercitation ullamco laboris nisi ut aliquip ex
						ea commodo consequat. Duis aute irure dolor in
						reprehenderit in voluptate velit esse cillum dolore eu
						fugiat nulla pariatur. The only thing left for us humans
						to do, was actually enjoy the beer!
					</p>
					<a className="btn btn-block btn-red justify-self-end">
						Watch the video
					</a>
				</div>
				<div className="flex-1 overflow-visible pt-8 flex justify-center">
					<img
						className="absolute transition -mt-52 ml-20 duration-2500 ease-out opacity-75"
						style={{ width: '1000px' }}
						src="/images/beerbot-2.png"
					/>
				</div>
			</div>
		</Section>
	);
}
