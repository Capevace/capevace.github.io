
import Macintosh, { SPACE, CURSOR } from "@/components/Macintosh";
import ListmateSection from "@/components/sections/ListmateSection";
import ICloudPhotosSection from "@/components/sections/ICloudPhotosSection";
import BildschirmSection from "@/components/sections/BildschirmSection";
import SaufChatSection from "@/components/sections/SaufChatSection";
import PageLayout from "@/components/layouts/PageLayout";
import BeerbotSection from "@/components/sections/BeerbotSection";
import BlankSection from "@/components/sections/BlankSection";
import TextContent from "@/components/common/TextContent";
import Link from "next/link";
import Image from "next/image";
import portraitSrc from "@/public/images/portrait.png";
import DomosSection from "@/components/sections/DomosSection";
import DataWizardSection from "@/components/sections/DataWizardSection";
import MoreSection from "@/components/sections/MoreSection";
import Head from "@/components/layouts/Head";
import Navbar from "@/components/Navbar";
import Tag from "@/components/common/Tag";

const MACINTOSH_ANIMATION = [
    {
        text: "",
        interval: 100,
    },
    {
        text: [
            `\n\n${SPACE.repeat(9)}<bold>matOS\n\n${SPACE.repeat(7)}Booting`,
        ],
        interval: 100,
    },
    {
        text: "...",
        interval: 300,
    },
    {
        clear: true,
        text: ["$ "],
        delay: 300,
        interval: 500,
        suffix: CURSOR,
    },
    {
        delay: 500,
        text: "./hello.sh",
        interval: 125,
        suffix: CURSOR,
    },
    {
        text: "\n",
        delay: 300,
        interval: 500,
        suffix: CURSOR,
    },
    {
        delay: 100,
        text: ["\nInitializing page."],
        interval: 200,
        suffix: "\n" + CURSOR,
    },
    {
        text: "..",
        interval: 600,
        suffix: "\n" + CURSOR,
    },
    {
        delay: 1000,
        text: ["\n\n<bold>", ...Array.from("Hello, I am Lukas!\n\n")],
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
        text: "^C",
        interval: 100,
        suffix: CURSOR,
    },
    {
        clear: true,
        text: ["$ "],
        delay: 300,
        interval: 300,
        suffix: CURSOR,
    },
    {
        delay: 600,
        text: "whoami",
        interval: 125,
        suffix: CURSOR,
    },
    {
        text: "\n",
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
        text: "^C",
        interval: 100,
        suffix: CURSOR,
    },
    {
        clear: true,
        text: ["$ "],
        delay: 300,
        interval: 300,
        suffix: CURSOR,
    },
    {
        delay: 600,
        text: "ls projects/",
        interval: 80,
        suffix: CURSOR,
    },
    {
        text: "\n",
        delay: 300,
        interval: 500,
        suffix: CURSOR,
    },
    {
        delay: 100,
        text: "\nCheck out my projects\nand my open-source\nwork!\n\n",
        interval: 60,
        suffix: CURSOR,
    },
    {
        delay: 2000,
        text: "^C",
        interval: 100,
        suffix: CURSOR,
    },
    {
        clear: true,
        text: ["$ "],
        delay: 300,
        interval: 300,
        suffix: CURSOR,
    },
    {
        delay: 600,
        text: "open mateffy.png",
        interval: 80,
        suffix: CURSOR,
    },
    {
        text: "\n",
        delay: 300,
        interval: 500,
        suffix: CURSOR,
    },
    {
        image: "profile-pic",
        interval: 200,
    },
];

function HeaderTag({ children }) {
    return (
        <Tag className="tag-lg bg-teal-700/20 border border-primary-700 bg-gradient-to-br from-primary-800 to-primary-950 text-teal-100 cursor-default font-light pb-1.5 px-3 font-smono ">
            {children}
        </Tag>
    );
}

function HomeHeader() {
    return (
        <section className="w-full bg-teal-600 text-teal-50 px-5 md:px-14 py-8 pb-16 relative">
            <div className="absolute inset-0 bg-teal-900 bg-opacity-50 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] hue-rotate-[273deg] bg-[url('/images/blur.png')]"></div>
            <div className="absolute inset-0 header-background"></div>

            <Navbar />

            <div className="flex flex-col-reverse gap-20 md:gap-0 md:flex-row items-center md:items-start justify-center xl:gap-40 w-full relative">
                <Macintosh
                    animation={MACINTOSH_ANIMATION}
                    className="max-w-lg md:max-w-3xl -ml-64 md:-ml-[30rem] transform xl:translate-x-20"
                />
                <div className="text-center pt-12 md:pt-20">
                    <h1 className="font-bold text-teal-100 text-4xl md:text-6xl mb-2 md:mb-5">
                        Lukas Mateffy
                    </h1>
                    <h2 className="font-bold text-2xl md:text-4xl text-teal-100 opacity-50 mb-8 md:mb-16">
                        Developer & Inventor
                    </h2>

                    {/* <p className="font-bold text-sm text-teal-100 opacity-50 mb-4">
                        making software
                    </p>
                    <tags className="flex items-center justify-center gap-3 mb-10">
                        <HeaderTag>Concept</HeaderTag>
                        <HeaderTag>Design</HeaderTag>
                        <HeaderTag>Architecture</HeaderTag>
                        <HeaderTag>Code</HeaderTag>
                    </tags> */}

                    <p className="font-bold text-sm text-teal-100 opacity-50 mb-4">
                        tinkering with
                    </p>
                    <tags className="flex flex-wrap items-center justify-center gap-3 max-w-lg">
                        <HeaderTag>Web Apps</HeaderTag>
                        <HeaderTag>LLM-based Tools</HeaderTag>
                        <HeaderTag>Machine Learning</HeaderTag>
                        <HeaderTag>Real Estate Technology</HeaderTag>
                        <HeaderTag>Home Automation</HeaderTag>
                        <HeaderTag>Robotics</HeaderTag>
                    </tags>
                </div>
            </div>
        </section>
    );
}

function AboutSection() {
    return (
        <BlankSection>
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 2xl:p-0">
                <TextContent className="col-span-3 relative z-10">
                    <article className="lg:max-w-xl">
                        <h2 className="mt-4 mb-10 text-[#224560] text-5xl font-handwriting font-normal">
                            Hello there, stranger!
                        </h2>
                        <p>
                            I'm Lukas, a professional nerd-for-hire who loves
                            building digital tools for digital problems. I
                            specialize on the web as a platform, and I thrive on
                            envisioning, designing, and implementing complex
                            software solutions. Currently, I'm CTO @{" "}
                            <a href="https://domos.de">domos</a>, where we're
                            developing technology to enable efficient
                            digitalization in the real estate industry.
                        </p>

                        <p>
                            I studied at{" "}
                            <a href="https://leuphana.de">
                                Leuphana University
                            </a>
                            , where I explored the world of robotics and found
                            new ways to leverage technology to solve real-world
                            problems <em>(or create new ones)</em>. My current
                            academic focus centers around using large language
                            models (LLMs) and other machine learning approaches
                            to improve data extraction from analog sources and
                            digital twin creation.
                        </p>
                        <p>
                            When I'm not busy working, then I'm.. well... still
                            working, as a I really enjoy working on{" "}
                            <Link href="/projects">open source projects</Link>{" "}
                            that range from fun to useful{" "}
                            <em>(or sometimes, both)</em>.
                        </p>
                        <p>
                            If you want to know more about me or my projects,
                            feel free to check out my{" "}
                            <a href="https://twitter.com/capevace">Twitter</a>{" "}
                            and <a href="https://github.com/capevace">GitHub</a>{" "}
                            profiles. Or you can contact me directly via{" "}
                            <a href="mailto:hello@mateffy.me">email</a> or
                            LinkedIn. I'm always open to new opportunities and
                            collaborations.
                        </p>
                    </article>
                </TextContent>
                <figure className="hidden sm:block max-w-2xl absolute right-0 opacity-10 z-0 lg:relative lg:opacity-95 lg:-mr-52 -mt-10 -mb-32 col-span-2 transform translate-x-1/4 lg:-translate-x-10 xl:-translate-x-32">
                    <Image
                        src={portraitSrc}
                        alt="Lukas Mateffy"
                        className="flex-shrink-0"
                    />
                </figure>
            </div>
        </BlankSection>
    );
}

const Home = () => {
    return (
        <PageLayout header={<HomeHeader />}>
            <Head
                title={
                    "Lukas Mateffy – Software Architect, Developer & Designer"
                }
                useRawTitle
            />

            <AboutSection />
            <DomosSection />
			<DataWizardSection />
			<BeerbotSection />
            <BildschirmSection />
            <ListmateSection />
            <ICloudPhotosSection />
            <SaufChatSection />
			<MoreSection />
        </PageLayout>
    );
};

export default Home;
