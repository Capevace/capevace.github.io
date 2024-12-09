import PageLayout from "@/components/layouts/PageLayout";
import Head from "@/components/layouts/Head";
import BlankSection from "../components/sections/BlankSection";
import PackageCard from "./components/PackageCard";

export default function ProjectsIndex({ projects }) {
    const pageMeta = {
        title: "High Quality Open-Source",
        subtitle: "High Quality Libraries for Laravel and JavaScript",
        color: "violet",
    };

    const packages = [
        {
            title: "LLM Magic 🪄",
            subtitle: "The missing AI Toolkit for Laravel – everything you need to build AI features, chatbots and apps",
            description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.",
            packageName: "mateffy/llm-magic",
            color: "slate",
        },
        {
            title: "AI Translations 🌍",
            subtitle: "Turn-key file management, with folders and unlimited file sources",
            description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.",
            packageName: "mateffy/llm-magic",
            color: "slate",
        },
        {
            title: "Color 🎨",
            subtitle: "Type-safe color parsing, manipulating and formatting",
            description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.",
            packageName: "mateffy/color",
            color: "slate",
            githubUrl: "https://github.com/capevace/color",
            example: `
$color = Color::rgb(255, 0, 0)
    ->hue(25, add: true)
    ->saturation(0.5)
    ->alpha(0.5)
    ->toHex(uppercase: true, alpha: true);
            `.trim(),
        },
        {
            title: "Cabinet 🗄",
            subtitle: "Turn-key file management, with folders and unlimited file sources",
            description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.",
            packageName: "mateffy/llm-magic",
            color: "slate",
        },
    ];

    return (
        <PageLayout meta={pageMeta}>
            <Head title={"Quality Open-Source Packages and Libraries"} />

            <BlankSection contentClassName="max-w-4xl mx-auto">
                <h2 className="font-extrabold text-6xl text-slate-200 uppercase mb-10">
                    Laravel & PHP ecosystem
                </h2>

                {packages.map((pkg, index) => (
                    <PackageCard key={index} {...pkg} />
                ))}
            </BlankSection>

            <BlankSection contentClassName="max-w-4xl mx-auto">
                <h2 className="font-semibold text-lg">
                    JavaScript ecosystem
                </h2>
            </BlankSection>
        </PageLayout>
    );
}
