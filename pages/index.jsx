import Head from 'next/head';
import Image from 'next/image';
import Navbar from '@/components/Navbar';

const Home = () => {
	return (
		<>
			<section className="min-h-screen w-full bg-teal-900 text-purple-50 px-14 py-8 relative">
				<div className="absolute inset-0 bg-teal-900 bg-opacity-50 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] hue-rotate-[273deg] bg-[url('/images/bildschirm-bg.jpg')]"></div>
				<div className="absolute inset-0 header-background"></div>
				
				<Navbar />

				<div className="flex w-full relative">
					<figure className="max-w-3xl relative -ml-64">
						<img
							src="/images/macintosh.png"
							className="w-full filter grayscale-[0.6]"
						/>
						<img
							src="/images/screen_1.png"
							className="absolute inset-0 w-[28.6%]"
							style={{ transform: 'translate(219%, 35%)' }}
						/>
					</figure>
					<div className="text-right flex-1 px-10 pt-20">
						<h1 className="font-bold text-6xl mb-4">
							Lukas Mateffy
						</h1>
						<h2 className="font-bold text-4xl text-white opacity-50">
							Software Developer
						</h2>
					</div>
				</div>
			</section>

			<section className="min-h-screen w-full bg-slate-800 text-slate-50 px-14 py-20 pt-32 relative clip-wave">
				<div className="absolute inset-0 bg-purple-900 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] hue-rotate-[301deg] grayscale-[0.7] bg-[url('/images/bildschirm-bg.jpg')]"></div>

				<h1 className="font-semibold text-3xl mb-4 flex items-center justify-between gap-4 relative px-10">
					Listmate
					<div className="flex items-center gap-2">
						<a
							href="/tags/open-source"
							className="tag tag-slate tag-subtle"
						>
							Open-Source
						</a>
						<a
							href="/tags/typescript"
							className="tag tag-slate tag-subtle"
						>
							Software
						</a>
						<a
							href="/tags/typescript"
							className="tag tag-slate tag-subtle"
						>
							Linked-Data
						</a>
					</div>
				</h1>

				<div className="flex w-full relative gap-10">
					<div className="w-2/5 px-10">
						<h2 className="font-semibold text-2xl text-slate-300 mb-10">
							Opinionated JavaScript framework for building
							real-time dashboards
						</h2>
						<p className="text-lg mb-8">
							Lorem ipsum dolor sit amet, consectetur adipisicing
							elit, sed do eiusmod tempor incididunt ut labore et
							dolore magna aliqua. Ut enim ad minim veniam, quis
							nostrud exercitation ullamco laboris nisi ut aliquip
							ex ea commodo consequat. Duis aute irure dolor in
							reprehenderit in voluptate velit esse cillum dolore
							eu fugiat nulla pariatur. Excepteur sint occaecat
							cupidatat non proident, sunt in culpa qui officia
							deserunt mollit anim id est laborum.
						</p>
						<a className="btn btn-block btn-slate">Read more</a>
					</div>
					<div className="flex-1 overflow-visible pt-0">
						<img
							className="absolute transition duration-2500 ease-out w-4/5"
							src="/images/listmate-screenshot.png"
						/>
					</div>
				</div>
			</section>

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
							Opinionated JavaScript framework for building
							real-time dashboards
						</h2>
						<p className="text-lg mb-5">
							Lorem ipsum dolor sit amet, consectetur adipisicing
							elit, sed do eiusmod tempor incididunt ut labore et
							dolore magna aliqua. Ut enim ad minim veniam, quis
							nostrud exercitation ullamco laboris nisi ut aliquip
							ex ea commodo consequat. Duis aute irure dolor in
							reprehenderit in voluptate velit esse cillum dolore
							eu fugiat nulla pariatur. Excepteur sint occaecat
							cupidatat non proident, sunt in culpa qui officia
							deserunt mollit anim id est laborum.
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

			<section className="min-h-screen w-full bg-yellow-400 text-yellow-900 px-14 py-20 pt-32 relative clip-wave">
				<div
					className="absolute inset-0 bg-transparent bg-top transform transition duration-2500 ease-out bg-screenshot filter hue-rotate-[138deg] brightness-[5] saturate-[0.8] blur-[30px] bg-[url('/images/bildschirm-bg.jpg')] smart-bg smart-bg-fallback"
					data-smart-bg-src="/images/bildschirm-bg.jpg"
					style={{ 
						filter: 'hue-rotate(138deg) brightness(5) saturate(0.8) blur(30px)'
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
							Peer-to-peer group video calls and Spotify playback
							sync
						</h2>
						<p className="text-lg mb-5">
							Lorem ipsum dolor sit amet, consectetur adipisicing
							elit, sed do eiusmod tempor incididunt ut labore et
							dolore magna aliqua. Ut enim ad minim veniam, quis
							nostrud exercitation ullamco laboris nisi ut aliquip
							ex ea commodo consequat. Duis aute irure dolor in
							reprehenderit in voluptate velit esse cillum dolore
							eu fugiat nulla pariatur. Excepteur sint occaecat
							cupidatat non proident, sunt in culpa qui officia
							deserunt mollit anim id est laborum.
						</p>
						<a className="btn btn-block btn-yellow mb-2">
							Read more
						</a>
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
		</>
	);
};

export default Home;
