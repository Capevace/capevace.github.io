import PageLayout from "@/components/layouts/PageLayout";
import Head from "@/components/layouts/Head";
import BlankSection from "../components/sections/BlankSection";
import PackageCard from "./components/PackageCard";
import { Library, ComposerRequire, Code, GetStartedButton, GitHubButton, NpmInstall, Screenshot } from "./components/PackageCardComponents";

export default function ProjectsIndex({ projects }) {
    const pageMeta = {
        title: "High Quality Open-Source",
        subtitle: "High Quality Libraries for Laravel and JavaScript",
        color: "violet",
    };

    return (
        <PageLayout meta={pageMeta}>
            <Head title={"Quality Open-Source Packages and Libraries"} />

            <BlankSection contentClassName="max-w-4xl mx-auto">
                <h2 className="font-extrabold text-6xl text-slate-200 uppercase mb-10">
                    Laravel & PHP ecosystem
                </h2>

                <PackageCard
                    title="LLM Magic 🪄"
                    subtitle="The missing AI Toolkit for Laravel – everything you need to build AI features, chatbots and apps"
                    description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
                >
                    <ComposerRequire>mateffy/llm-magic</ComposerRequire>
                </PackageCard>

                <PackageCard
                    title="AI Translations 🌍"
                    subtitle="Turn-key file management, with folders and unlimited file sources"
                    description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
                >
                    <ComposerRequire>mateffy/ai-translations</ComposerRequire>
                    <Screenshot src="/images/ai-translations-screenshot.png" alt="AI Translations in action" />
                </PackageCard>

                <PackageCard
                    title="Color 🎨"
                    subtitle="Type-safe color parsing, manipulating and formatting"
                    description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
                    githubUrl="https://github.com/capevace/color"
                >
                    <ComposerRequire>mateffy/color</ComposerRequire>
                    <Code>
                        {`
$color = Color::rgb(255, 0, 0)
    ->hue(25, add: true)
    ->saturation(0.5)
    ->alpha(0.5)
    ->toHex(uppercase: true, alpha: true);
                        `.trim()}
                    </Code>
                    <GetStartedButton href="https://github.com/capevace/color" />
                    <GitHubButton href="https://github.com/capevace/color" />
                </PackageCard>

                <PackageCard
                    title="Cabinet 🗄"
                    subtitle="Turn-key file management, with folders and unlimited file sources"
                    description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
                >
                    <ComposerRequire>mateffy/cabinet</ComposerRequire>
                </PackageCard>
            </BlankSection>

            <BlankSection contentClassName="max-w-4xl mx-auto">
                <h2 className="font-semibold text-lg">
                    JavaScript ecosystem
                </h2>

                <PackageCard
                    title="React Color Picker 🎨"
                    subtitle="A customizable color picker component for React"
                    description="An easy-to-use and highly customizable color picker component for React applications."
                    color="blue"
                >
                    <NpmInstall>react-color-picker-component</NpmInstall>
                    <Screenshot src="/images/react-color-picker-screenshot.png" alt="React Color Picker demo" />
                </PackageCard>
            </BlankSection>
        </PageLayout>
    );
}
