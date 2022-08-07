import Head from '@/components/layouts/Head';
import Navbar from '@/components/Navbar';
import Macintosh, { SPACE, CURSOR } from '@/components/Macintosh';
import ListmateSection from '@/components/sections/Listmate';
import BildschirmSection from '@/components/sections/Bildschirm';
import SaufChatSection from '@/components/sections/SaufChat';
import PageLayout from '@/components/layouts/PageLayout';
import BeerbotSection from '@/components/sections/Beerbot';

const MACINTOSH_ANIMATION = [
	{
		text: '',
		interval: 100,
	},
	{
		text: [
			`\n\n${SPACE.repeat(9)}<bold>matOS\n\n${SPACE.repeat(7)}Booting`,
		],
		interval: 100,
	},
	{
		text: '...',
		interval: 300,
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 500,
		suffix: CURSOR,
	},
	{
		delay: 500,
		text: './hello.sh',
		interval: 125,
		suffix: CURSOR,
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR,
	},
	{
		delay: 100,
		text: ['\nInitializing page.'],
		interval: 200,
		suffix: '\n' + CURSOR,
	},
	{
		text: '..',
		interval: 600,
		suffix: '\n' + CURSOR,
	},
	{
		delay: 1000,
		text: ['\n\n<bold>', ...Array.from('Hello, I am Lukas!\n\n')],
		interval: 100,
		suffix: CURSOR,
	},
	// {
	// 	delay: 600,
	// 	text: ['\n\nLoading profile.png.'],
	// 	interval: 600,
	// },
	// {
	// 	text: '..',
	// 	interval: 900,
	// },
	// {
	// 	image: 'profile-pic',
	// 	interval: 200,
	// },
	{
		delay: 1300,
		text: '^C',
		interval: 100,
		suffix: CURSOR,
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 300,
		suffix: CURSOR,
	},
	{
		delay: 600,
		text: './about.sh',
		interval: 125,
		suffix: CURSOR,
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR,
	},
	{
		delay: 100,
		text: "\nI'm a software dev,\nspecialising in the\nweb platform!\n\n",
		interval: 60,
		suffix: CURSOR,
	},
	{
		delay: 2000,
		text: '^C',
		interval: 100,
		suffix: CURSOR,
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 300,
		suffix: CURSOR,
	},
	{
		delay: 600,
		text: './portfolio.sh',
		interval: 80,
		suffix: CURSOR,
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR,
	},
	{
		delay: 100,
		text: '\nCheck out my projects\nand my open-source\nwork!\n\n',
		interval: 60,
		suffix: CURSOR,
	},
	{
		delay: 2000,
		text: '^C',
		interval: 100,
		suffix: CURSOR,
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 300,
		suffix: CURSOR,
	},
	{
		delay: 600,
		text: './show-face.sh',
		interval: 80,
		suffix: CURSOR,
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR,
	},
	{
		image: 'profile-pic',
		interval: 200,
	},
];

function HeaderTag({ children }) {
	return (
		<tag className="tag-lg bg-teal-700 text-teal-100 cursor-default font-bold">
			{children}
		</tag>
	);
}

function HomeHeader() {
	return (
		<section className="min-h-screen w-full bg-teal-900 text-teal-50 px-14 py-8 relative">
			<div className="absolute inset-0 bg-teal-900 bg-opacity-50 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] hue-rotate-[273deg] bg-[url('/images/bildschirm-bg.jpg')]"></div>
			<div className="absolute inset-0 header-background"></div>

			<Navbar />

			<div className="flex w-full relative">
				<Macintosh animation={MACINTOSH_ANIMATION} />
				<div className="text-center flex-1 px-10 pt-24">
					<h1 className="font-bold text-teal-100 text-6xl mb-5">
						Lukas Mateffy
					</h1>
					<h2 className="font-bold text-4xl text-teal-100 opacity-50 mb-16">
						Software Developer
					</h2>

					<p className="font-bold text-sm text-teal-100 opacity-50 mb-4">
						I like
					</p>
					<tags className="flex items-center justify-center gap-3">
						<HeaderTag>Web</HeaderTag>
						<HeaderTag>IT</HeaderTag>
						<HeaderTag>Robotics</HeaderTag>
					</tags>
				</div>
			</div>
		</section>
	);
}

const Home = () => {
	return (
		<PageLayout header={<HomeHeader />}>
			<Head
				title={
					'Lukas Mateffy – Software Architect, Developer & Designer'
				}
				useRawTitle
			/>

			<ListmateSection />
			<BildschirmSection />
			<BeerbotSection />
			<SaufChatSection />
		</PageLayout>
	);
};

export default Home;
