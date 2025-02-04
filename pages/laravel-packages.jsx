import PageLayout from "@/components/layouts/PageLayout";
import Head from "@/components/layouts/Head";
import BlankSection from "@/components/sections/BlankSection";
import PackageCard, { UnderConstruction } from "@/components/PackageCard";
import { Library, ComposerRequire, Code, GetStartedButton, GitHubButton, NpmInstall, Screenshot, CommandPrompt, FeatureList, FeatureListItem, EmojiIcon } from "@/components/PackageCardComponents";
import FeatureBox from "@/components/common/FeatureBox";
import React from "react";
import {
	CardList,
	FileEarmarkSpreadsheet,
	PersonCheck,
	EnvelopeFill,
	JournalCode,
	Github,
	Cpu
} from 'react-bootstrap-icons';
import NormalProjectHeader, {Features} from "@/components/headers/NormalProjectHeader";
import cabinetSrc from "@/public/images/cabinet.webp";
import ButtonGroup from "@/components/common/ButtonGroup";
import Button from "@/components/common/Button";

const MiniHeading = ({ children }) => <p className="text-primary-600 font-semibold text-xs mb-2">{children}</p>;

function CheckIcon(props) {
	return (
		<svg {...props} className={`${props.className} w-6 h-6 -mr-0.25 text-teal-500`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
			<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
		</svg>
	);
}

function Header(props) {
	return (
		<NormalProjectHeader
			{...props}
			imageSrc={cabinetSrc.src}
			imageClassName={'opacity-60 hidden lg:block filter hue-rotate-[-5deg] pointer-events-none'}
			aside={(
				<LaravelIcon className={'absolute hidden lg:block top-0 right-0 mt-[12.5rem] mr-52 xl:mr-64 w-16 filter saturate-200 brightness-[1000] grayscale opacity-50 rotate-[-14deg] skew-x-[15deg] pointer-events-none'}/>
			)}
		>
			<Features title="These packages...">
				<ul className="list-disc list-inside text-xl pl-4 flex flex-col gap-2 mt-3">
					<li className="text-primary-400">
						<p className="inline text-primary-200">
							work best with the{' '}
							<a href={'https://tallstack.dev/'} className="font-semibold text-primary-100">
								TALL stack
							</a>{' '}
						</p>
					</li>
					<li className="text-primary-400">
						<p className="inline text-primary-200">
							focus heavily on{' '}
							<span className="font-semibold text-primary-100">
								developer experience
							</span>{' '}
						</p>
					</li>
					<li className="text-primary-400">
						<p className="inline text-primary-200">
							have{' '}
							<span className="font-semibold text-primary-100">
								modern PHP 8+
							</span>{' '}
							features
						</p>
					</li>
					<li className="text-primary-400">
						<p className="inline text-primary-200">
							come with integrations for{' '}
							<a href="https://filamentphp.com" className="font-semibold text-primary-100">
								Filament
							</a>{' '}
						</p>
					</li>
					<li className="text-primary-400">
						<p className="inline text-primary-200">
							are tested in{' '}
							<span className="font-semibold text-primary-100">
								production applications
							</span>
						</p>
					</li>
				</ul>
			</Features>

		</NormalProjectHeader>
	)
}

export default function ProjectsIndex({ projects }) {
    const pageMeta = {
        title: "Laravel packages",
        subtitle: "Powerful and high quality open-source packages for Laravel and PHP",
        color: "rose",
    };

	const Strong = ({ children }) => <strong className="font-semibold">{children}</strong>;

    return (
        <PageLayout meta={pageMeta} header={<Header meta={pageMeta} />}>
            <Head title={"Quality Open-Source Packages and Libraries"} />

            <BlankSection contentClassName="max-w-4xl mx-auto">
                {/* <h2 className="font-extrabold text-6xl text-slate-200 uppercase mb-10">
                    Laravel & PHP ecosystem
                </h2> */}


                <PackageCard
					packageName="PHP"
                    title="LLM Magic 🪄"
                    subtitle="The missing AI Toolkit for Laravel – everything you need to build AI features, chatbots and apps"
                    // description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
					raw={(
						<FeatureList padded={false}>
							<FeatureListItem align="start">
								<EmojiIcon>🎭</EmojiIcon>
								<span> <Strong>Multi-Provider Support</Strong> – Switch between Claude, GPT-4, Gemini, and others with a single line of code. No vendor lock-in.</span>
							</FeatureListItem>
							<FeatureListItem align="start">
								<EmojiIcon>🔬</EmojiIcon>
								<span> <Strong>JSON Schema based</Strong> – Extract structured data from unstructured content with automatic JSON schema validation and type casting.</span>
							</FeatureListItem>
							<FeatureListItem align="start">
								<EmojiIcon>🚀</EmojiIcon>
								<span> <Strong>Smart Document Processing</Strong> – Automatically handle PDFs, images, and documents with intelligent chunking and batching. No more manual content splitting.</span>
							</FeatureListItem>
							<FeatureListItem align="start">
								<EmojiIcon>🛠️</EmojiIcon>
								<span> <Strong>Developer Experience Focus</Strong> – Fluent interface, great IDE support, and detailed documentation. Start building in minutes, not hours.</span>
							</FeatureListItem>
							<FeatureListItem align="start">
								<EmojiIcon>🔍</EmojiIcon>
								<span> <Strong>Generative UI</Strong> – Automatically generate UIs for your data using the same JSON schema. No manual form building.</span>
							</FeatureListItem>
							<FeatureListItem align="start">
								<EmojiIcon>🎯</EmojiIcon>
								<span> <Strong>Built for Laravel</Strong> – Beautiful Laravel-style syntax that feels natural. Use the tools and patterns you already know and love.</span>
							</FeatureListItem>
						</FeatureList>
					)}
					aside={(
						<UnderConstruction />
					)}
                >
					<MiniHeading>Installation</MiniHeading>
                    <ComposerRequire className="mb-5">mateffy/llm-magic</ComposerRequire>
					<MiniHeading>Example</MiniHeading>
					<Code className="mb-5">
                        {`
$answer = Magic::chat()
	->model('anthropic/claude-3.5-sonnet')
	->prompt('What is the capital of France?')
	->text();
	
// -> Paris

$invoice = Magic::extract()
	->schema([
		'type' => 'object',
		'properties' => [
			'amount' => ['type' => 'float'],
			'invoice_number' => ['type' => 'string'],
		],
	])
	->file('path/to/invoice.pdf', disk: 's3')
	->send();
	
// -> ['amount' => 123.45, 'invoice_number' => 'INV-123']

$answer = Magic::chat()
	->tools([
		'add' => fn (int $a, int $b) => $a + $b,
		'subtract' => fn (int $a, int $b) => $a - $b,
		'multiply' => fn (int $a, int $b) => $a * $b,
		'divide' => fn (int $a, int $b) => $a / $b,
	])
	->prompt('What is 2 + 2 - (3 * 4)?')
	->lastText();
	
// -> I've calculated the answer to be -8.`.trim()}
                    </Code>
					<div className="flex items-center gap-2">
						<GetStartedButton href="https://github.com/capevace/llm-magic" />
						<GitHubButton href="https://github.com/capevace/llm-magic" />
					</div>
                </PackageCard>

                <PackageCard
					packageName="Laravel"
                    title="AI Translations 🌍"
                    subtitle="Keep your Laravel translations up-to-date with AI-powered translation tools"
                    // description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
					raw={(
						<FeatureList>
							<FeatureListItem>
								<EmojiIcon>🌐</EmojiIcon>
								<span> Automatic translation of Laravel language files</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🔄</EmojiIcon>
								<span> Translate to new languages or update existing ones without full regeneration</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🧠</EmojiIcon>
								<span> Context-aware translations</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🔍</EmojiIcon>
								<span> Smart detection of missing translations</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>💬</EmojiIcon>
								<span> Interactive chat mode for translation refinement</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>✅</EmojiIcon>
								<span> Validation tools for quality assurance</span>
							</FeatureListItem>
						</FeatureList>
					)}
				>
					<MiniHeading>Installation</MiniHeading>
					<ComposerRequire className="mb-4">--dev mateffy/ai-translations</ComposerRequire>
					<MiniHeading>Quickstart</MiniHeading>
					<CommandPrompt className="mb-4">php artisan <span className="text-primary-600">translate</span></CommandPrompt>
                    <Code className="mb-5" copyable={false}>
                        {`
AI Translator [Source: en]

Translating 'en/validation.php'...
 ↳ translating 4 missing keys to 'de'...
 ↳ no missing translations for 'fr'...
 ↳ translating everything to 'es'...
 ...
                        `.trim()}
                    </Code>
                    <div className="flex items-center gap-2">
						<GetStartedButton href="https://github.com/capevace/ai-translations-for-laravel" />
						<GitHubButton href="https://github.com/capevace/ai-translations-for-laravel" />
					</div>
                </PackageCard>

                <PackageCard
					packageName="PHP"
                    title={<>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-indigo-300 via-indigo-600 to-indigo-400 bg-clip-text'}>C</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-teal-300 via-teal-600 to-teal-400 bg-clip-text'}>o</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-rose-300 via-rose-600 to-rose-400 bg-clip-text'}>l</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-blue-300 via-blue-600 to-blue-400 bg-clip-text'}>o</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-orange-300 via-orange-600 to-orange-400 bg-clip-text'}>r</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-emerald-300 via-emerald-600 to-emerald-400 bg-clip-text'}>f</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-yellow-300 via-yellow-600 to-yellow-400 bg-clip-text'}>u</span>
						<span className={'text-transparent bg-gradient-to-br drop-shadow-sm from-violet-300 via-violet-600 to-violet-400 bg-clip-text'}>l</span>
						<span className={'ml-2'}>🎨</span>
					</>}
                    subtitle="Type-safe color parsing, manipulating and formatting"
                    // description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
                    githubUrl="https://github.com/capevace/color"
					raw={(
						<FeatureList>
							<FeatureListItem>
								<span className="text-2xl">🎨</span>
								<span> Manipulate your colors with hue, lighten, alpha and similar methods</span>
							</FeatureListItem>
							<FeatureListItem>
								<span className="text-2xl">💅</span>
								<span> Format your colors as Hex, RGB, HSL and more</span>
							</FeatureListItem>
							<FeatureListItem>
								<span className="text-2xl">👨‍💻</span>
								<span> Fully typed and documented, developer focused API</span>
							</FeatureListItem>
							<FeatureListItem>
								<span className="text-2xl">✨</span>
								<span> Generate new 50-950 color palettes from a single color</span>
							</FeatureListItem>
							<FeatureListItem>
								<span className="text-2xl">🔩</span>
								<span> Natively supports Tailwind and Filament color definitions</span>
							</FeatureListItem>
						</FeatureList>
					)}
                >
					<MiniHeading>Installation</MiniHeading>
                    <ComposerRequire className="mb-4">mateffy/color</ComposerRequire>
					<MiniHeading>Example</MiniHeading>
                    <Code className="mb-5">
                        {`
$color = Color::rgb(255, 0, 0)
    ->hue(25, add: true)
    ->saturation(0.5)
    ->alpha(0.5)
    ->toHex(uppercase: true, alpha: true);
                        `.trim()}
                    </Code>
                    <div className="flex items-center gap-2">
						<GetStartedButton href="https://github.com/capevace/color" />
						<GitHubButton href="https://github.com/capevace/color" />
					</div>
                </PackageCard>

                <PackageCard
					packageName={'Laravel'}
                    title="Cabinet 🗄"
                    subtitle="Turn-key file management, with folders and unlimited file sources"
                    // description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
					aside={(
						<UnderConstruction />
					)}
					raw={(
						<FeatureList>
							<FeatureListItem>
								<EmojiIcon>🔄</EmojiIcon>
								<span> Laravel package unifies multiple file sources in single folder view</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>📁</EmojiIcon>
								<span> Complete folder system with nesting support through dedicated database table</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🔌</EmojiIcon>
								<span> Pre-built UI components and flexible API for custom integrations</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🎯</EmojiIcon>
								<span> Unified file type system categorizes files while maintaining format specifics</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🔗</EmojiIcon>
								<span> Attach files to Laravel models with polymorphic relationships</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🛠️</EmojiIcon>
								<span> Extensible source system supports any storage type or virtual files</span>
							</FeatureListItem>
						</FeatureList>
					)}
                >
					{/* 🔄 Laravel package unifies multiple file sources in single folder view.
					📁 Complete folder system with nesting support through dedicated database table.
					🔌 Pre-built UI components and flexible API for custom integrations.
					🎯 Unified file type system categorizes files while maintaining format specifics.
					🔗 Attach files to Laravel models with polymorphic relationships.
					🛠️ Extensible source system supports any storage type or virtual files. */}
					<MiniHeading>Installation</MiniHeading>
                    <ComposerRequire>mateffy/cabinet</ComposerRequire>
					<div className="flex items-center gap-2">
						<GetStartedButton href="https://github.com/capevace/cabinet" />
						<GitHubButton href="https://github.com/capevace/cabinet" />
					</div>
                </PackageCard>

				<PackageCard
					packageName={'Laravel'}
                    title="Tailpipe 🪈"
                    subtitle="Access Tailwind CSS variables in your PHP / Laravel code"
                    // description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies."
                    color="slate"
					// Access Tailwind CSS variables in your PHP code
					// Generates .php file containing your theme variables
					// Uses a Tailwind plugin, so it updates on every build
					// Integrations for Laravel, but can also be used in other PHP frameworks
					// Common variables are enabled by default, but you can enable more variables if you want

					raw={(
						<FeatureList>
							<FeatureListItem>
								<EmojiIcon>🪈</EmojiIcon>
								<span> Access Tailwind CSS variables in your PHP / Laravel code</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>📦</EmojiIcon>
								<span> Generates .php file containing your theme variables</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🔄</EmojiIcon>
								<span> Uses a Tailwind plugin, so it updates on every build</span>
							</FeatureListItem>
							<FeatureListItem>
								<LaravelIcon className="w-12 h-12 -mr-[0.2rem] -ml-1" />
								<span> Integrations for Laravel, but can also be used in other PHP frameworks</span>
							</FeatureListItem>
							<FeatureListItem>
								<EmojiIcon>🛠</EmojiIcon>
								<span> Common variables are enabled by default, but you can enable more variables if you want</span>
							</FeatureListItem>
						</FeatureList>
					)}
                >
					<MiniHeading>Installation</MiniHeading>
                    <ComposerRequire className="mb-5">mateffy/tailpipe</ComposerRequire>
					<MiniHeading>Example</MiniHeading>
					<Code className="mb-5">
						{`
$green500 = tailpipe('colors.green.500');
// -> #059669

$margin = tailpipe('spacing.4');
// -> 1rem

$primary = tailpipe('colors.primary.500');
// -> #your-theme-color`.trim()}
					</Code>
					<div className="flex items-center gap-2">
						<GetStartedButton href="https://github.com/capevace/tailpipe" />
						<GitHubButton href="https://github.com/capevace/tailpipe" />
					</div>
                </PackageCard>

				<h2 className={'text-center text-3xl font-semibold text-primary-500 mb-10'}>Why use these packages?</h2>
				<Columns />
            </BlankSection>
        </PageLayout>
    );
}


function LaravelIcon(props) {
	return (
		<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="#ff2d20" viewBox="0 0 1888 1888">
			<path d="M791.5 1714L215 1381.5c-8.5-5.5-15-8.5-15-19.5V357.5c0-8.158 5-13.5 9.5-16L502 173c9.5-5.5 17.5-5.5 26.5 0L819 340c11.5 6.5 12 15 12 22.5v622L1073.5 845V527c0-11 5-17.5 17-24.5L1380 336c7-4 12.5-4 19.5 0l295 170c9.5 5.5 10.5 12 10.5 21.5V858c0 10.5-2.5 16-13 22.5l-278.5 160v317c0 12.5-3 17.5-14 24L821 1714c-11 6-18.5 6-29.5 0zm-9-61.5v-279l-276-156c-9-5.5-15.5-9.5-15.5-23V543L248 403.5V1345zm583-307.5v-277L831 1373.5v279zm-25.528-318.167L1098 886.5 565 1194l241 137zM782.5 1012V403L540 543v609zm583-28V708l-243-140v277zm291-139V568l-243 140v276zm-267-179.5l242-139.5-242-139.5L1147 526zM757.635 361.004L515 221.5 273 361l242 140z"/>
		</svg>
	);
}

function Columns() {
	return (
		<div className="flex flex-col mb-48 md:flex-row w-full gap-y-20 md:gap-y-0 md:gap-x-5 lg:gap-x-10 mx-auto max-w-6xl justify-center">
			<FeatureBox
				title="Powerful extensions to the TALL ecosystem"
				icon={<Cpu size={70} />}
			>
				Most packages I make focus on the TALL stack: Tailwind CSS, Alpine.js, Laravel and Livewire.
				They are designed to work together and profit heavily from the opinionated design of the stack.
				Additionally, Filament is often supported as well.
			</FeatureBox>
			<FeatureBox
				title="Focus on developer experience"
				icon={<PersonCheck size={70} />}
			>
				All packages solve a direct need I had during my work.
				They are designed to be easy to use and require as little configuration as possible.
				This also means they are opinionated and might not fit every use case.
			</FeatureBox>
			<FeatureBox
				title="Modern PHP 8+ features"
				icon={<JournalCode size={70} />}
			>
				All packages are written in PHP 8 and use modern features like named arguments, type hints and return types.
				They are also fully typed and documented with examples to make your life easier.
			</FeatureBox>
		</div>
	);
}