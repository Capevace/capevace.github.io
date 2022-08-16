import Head from '@/components/layouts/Head';
import Navbar from '@/components/Navbar';
import Tag from '@/components/common/Tag';
import Macintosh, { SPACE, CURSOR } from '@/components/Macintosh';
import ListmateSection from '@/components/sections/ListmateSection';
import ICloudPhotosSection from '@/components/sections/ICloudPhotosSection';
import BildschirmSection from '@/components/sections/BildschirmSection';
import SaufChatSection from '@/components/sections/SaufChatSection';
import PageLayout from '@/components/layouts/PageLayout';
import BeerbotSection from '@/components/sections/BeerbotSection';

const MACINTOSH_ANIMATION = [
	{
		text: '',
		interval: 100
	},
	{
		text: [
			`\n\n${SPACE.repeat(9)}<bold>matOS\n\n${SPACE.repeat(7)}Booting`
		],
		interval: 100
	},
	{
		text: '...',
		interval: 300
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 500,
		suffix: CURSOR
	},
	{
		delay: 500,
		text: './hello.sh',
		interval: 125,
		suffix: CURSOR
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR
	},
	{
		delay: 100,
		text: ['\nInitializing page.'],
		interval: 200,
		suffix: '\n' + CURSOR
	},
	{
		text: '..',
		interval: 600,
		suffix: '\n' + CURSOR
	},
	{
		delay: 1000,
		text: ['\n\n<bold>', ...Array.from('Hello, I am Lukas!\n\n')],
		interval: 100,
		suffix: CURSOR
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
		suffix: CURSOR
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 300,
		suffix: CURSOR
	},
	{
		delay: 600,
		text: './about.sh',
		interval: 125,
		suffix: CURSOR
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR
	},
	{
		delay: 100,
		text: "\nI'm a software dev,\nspecialising in the\nweb platform!\n\n",
		interval: 60,
		suffix: CURSOR
	},
	{
		delay: 2000,
		text: '^C',
		interval: 100,
		suffix: CURSOR
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 300,
		suffix: CURSOR
	},
	{
		delay: 600,
		text: './portfolio.sh',
		interval: 80,
		suffix: CURSOR
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR
	},
	{
		delay: 100,
		text: '\nCheck out my projects\nand my open-source\nwork!\n\n',
		interval: 60,
		suffix: CURSOR
	},
	{
		delay: 2000,
		text: '^C',
		interval: 100,
		suffix: CURSOR
	},
	{
		clear: true,
		text: ['$ '],
		delay: 300,
		interval: 300,
		suffix: CURSOR
	},
	{
		delay: 600,
		text: './show-face.sh',
		interval: 80,
		suffix: CURSOR
	},
	{
		text: '\n',
		delay: 300,
		interval: 500,
		suffix: CURSOR
	},
	{
		image: 'profile-pic',
		interval: 200
	}
];

function HeaderTag({ children }) {
	return (
		<Tag className="tag-lg bg-teal-700 text-teal-100 cursor-default font-bold">
			{children}
		</Tag>
	);
}

function HomeHeader() {
	return (
		<section className="w-full bg-teal-900 text-teal-50 px-14 py-8 pb-16 relative">
			<div className="absolute inset-0 bg-teal-900 bg-opacity-50 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] hue-rotate-[273deg] bg-[url('/images/bildschirm-bg.jpg')]"></div>
			<div className="absolute inset-0 header-background"></div>

			<Navbar />

			<div className="flex flex-col-reverse gap-20 md:gap-0 md:flex-row items-center md:items-start justify-center xl:gap-40 w-full relative">
				<Macintosh
					animation={MACINTOSH_ANIMATION}
					className="max-w-lg md:max-w-3xl -ml-64 md:-ml-[30rem]"
				/>
				<div className="text-center px-10 pt-12 md:pt-28">
					<h1 className="font-bold text-teal-100 text-4xl md:text-6xl mb-2 md:mb-5">
						Lukas Mateffy
					</h1>
					<h2 className="font-bold text-2xl md:text-4xl text-teal-100 opacity-50 mb-8 md:mb-16">
						Software Developer
					</h2>

					<p className="font-bold text-sm text-teal-100 opacity-50 mb-4">
						making open-source software
					</p>
					<tags className="flex items-center justify-center gap-3">
						<HeaderTag>code</HeaderTag>
						<HeaderTag>architecture</HeaderTag>
						<HeaderTag>design</HeaderTag>
					</tags>

					<p className="font-bold text-sm text-teal-100 opacity-50 mb-4">
						building stuff
					</p>
					<tags className="flex items-center justify-center gap-3">
						<HeaderTag>home automation</HeaderTag>
						<HeaderTag>robotics</HeaderTag>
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
			<ICloudPhotosSection />
			<BeerbotSection />
			<BildschirmSection />
			<SaufChatSection />
		</PageLayout>
	);
};

export default Home;
