export default function SaufChatSection() {
	return (
		<section className="min-h-screen w-full bg-yellow-400 text-yellow-900 px-14 py-20 pt-32 relative clip-wave">
			<div
				className="absolute inset-0 bg-transparent bg-top transform transition duration-2500 ease-out bg-screenshot filter hue-rotate-[138deg] brightness-[5] saturate-[0.8] blur-[30px] bg-[url('/images/bildschirm-bg.jpg')] smart-bg smart-bg-fallback"
				data-smart-bg-src="/images/bildschirm-bg.jpg"
				style={{
					filter: 'hue-rotate(138deg) brightness(5) saturate(0.8) blur(30px)',
				}}
			></div>
			<h1 className="font-semibold text-3xl mb-2 flex items-center gap-4 relative px-10">
				SAUF.chat
				<div className="flex items-center gap-2">
					<a
						href="/tags/open-source"
						className="tag tag-yellow tag-subtle"
					>
						Software
					</a>
					<a
						href="/tags/typescript"
						className="tag tag-yellow tag-subtle"
					>
						WebRTC
					</a>
				</div>
			</h1>
			<div className="flex w-full relative gap-10">
				<div className="w-2/5 px-10">
					<h2 className="font-semibold text-2xl text-yellow-700 mb-10">
						Peer-to-peer group video calls and Spotify playback sync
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
					<a className="btn btn-block btn-yellow mb-2">Read more</a>
					<a
						href="https://sauf.chat"
						className="btn btn-block btn-yellow-inverted"
						target="_blank"
					>
						Open SAUF.chat
					</a>
				</div>
				<div className="flex-1 overflow-visible">
					<img
						className="absolute transition duration-2500 ease-out rounded-lg"
						style={{ width: '700px' }}
						src="/images/saufchat-screenshot.png"
					/>
				</div>
			</div>
		</section>
	);
}
