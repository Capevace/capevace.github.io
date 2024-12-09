import { Library, ComposerRequire, Code, GetStartedButton, GitHubButton } from "./PackageCardComponents";

export default function PackageCard({ title, subtitle, description, packageName, color, example, githubUrl }) {
    return (
        <div className="grid grid-cols-2 gap-x-20 mb-20">
            <div>
                <h2 className="mb-3 col-span-full">
                    <div className="font-extrabold text-2xl text-primary-500 mb-1">{title}</div>
                    <div className="text-xl text-slate-400">{subtitle}</div>
                </h2>
                <div className="prose">
                    <p>{description}</p>
                </div>
            </div>
            <Library color={color}>
                {githubUrl && (
                    <div className="flex items-center gap-2 mb-5 text-sm">
                        <GetStartedButton href={githubUrl} />
                        <GitHubButton href={githubUrl} />
                    </div>
                )}
                <div>
                    <p className="text-xs font-semibold text-primary-600 mb-2">Installation</p>
                    <ComposerRequire>{packageName}</ComposerRequire>
                    {example && (
                        <>
                            <p className="text-xs font-semibold text-primary-600 mb-2">Example</p>
                            <Code>{example}</Code>
                        </>
                    )}
                </div>
            </Library>
        </div>
    );
}
