import { useState } from "react";
import PageLayout from "@/components/layouts/PageLayout";
import Head from "@/components/layouts/Head";
import BlankSection from "../components/sections/BlankSection";
import { TimelineItem } from "../components/Timeline";
import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";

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
				

				<div className="grid grid-cols-2 gap-x-20 mb-20">
					<div>
						<h2 className="mb-3 col-span-full">
							<div className="font-extrabold text-2xl text-primary-500 mb-1">LLM Magic 🪄</div>
							<div className="text-xl text-slate-400">The missing AI Toolkit for Laravel – everything you need to build AI features, chatbots and apps</div>
						</h2>
						<div className="prose">
							<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.</p>
						</div>
					</div>
					<Library color={'slate'}>
						<div className="flex-1 font-mono">mateffy/llm-magic</div>
						<ComposerRequire>mateffy/llm-magic</ComposerRequire>
					</Library>
				</div>

				<div className="grid grid-cols-2 gap-x-20 mb-20">
					<div>
						<h2 className="mb-3 col-span-full">
							<div className="font-extrabold text-2xl text-primary-500 mb-1">AI Translations 🌍</div>
							<div className="text-xl text-slate-400">Turn-key file management, with folders and unlimited file sources</div>
						</h2>
						<div className="prose">
							<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.</p>
						</div>
					</div>
					<Library color={'slate'}>
						<div className="flex-1 font-mono">mateffy/llm-magic</div>
						<ComposerRequire>mateffy/llm-magic</ComposerRequire>
					</Library>
				</div>

				<div className="grid grid-cols-2 gap-x-20 mb-20">
					<div>
						<h2 className="mb-3 col-span-full">
							<div className="font-extrabold text-2xl text-primary-500 mb-1">Color 🎨</div>
							<div className="text-xl text-slate-400">Type-safe color parsing, manipulating and formatting</div>
						</h2>
						<div className="prose">
							<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.</p>
						</div>
					</div>
					<Library color={'slate'}>
						<div className="flex items-center gap-2 mb-5 text-sm">
							<GetStartedButton href="https://github.com/capevace/color" />
							<GitHubButton href="https://github.com/capevace/color" />
						</div>
						<div>
							<p className="text-xs font-semibold text-primary-600 mb-2">Installation</p>
							<ComposerRequire className="mb-3">mateffy/color</ComposerRequire>
							<p className="text-xs font-semibold text-primary-600 mb-2">Example</p>
							<Code className="text-xs">{`
$color = Color::rgb(255, 0, 0)
	->hue(25, add: true)
	->saturation(0.5)
	->alpha(0.5)
	->toHex(uppercase: true, alpha: true);
							`.trim()
							}</Code>
						</div>
					</Library>
				</div>

				<div className="grid grid-cols-2 gap-x-20 mb-20">
					<div>
						<h2 className="mb-3 col-span-full">
							<div className="font-extrabold text-2xl text-primary-500 mb-1">Cabinet 🗄</div>
							<div className="text-xl text-slate-400">Turn-key file management, with folders and unlimited file sources</div>
						</h2>
						<div className="prose">
							<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam nec purus nec nunc ultricies ultricies. Nullam nec purus nec nunc ultricies ultricies.</p>
						</div>
					</div>
					<Library color={'slate'}>
						<div className="flex-1 font-mono">mateffy/llm-magic</div>
						<ComposerRequire>mateffy/llm-magic</ComposerRequire>
					</Library>
				</div>
			</BlankSection>

			<BlankSection contentClassName="max-w-4xl mx-auto">
				<h2 className="font-semibold text-lg">
					JavaScript ecosystem
				</h2>
			</BlankSection>
		</PageLayout>
	);
}

export function Library({ color, children, ...props }) {
	const forColor = (map) => {
		return map[color];
	};

	const colors = forColor({
		indigo: ['border-indigo-200 text-indigo-900 [&_.bg-tag-inverted]:border-indigo-600/10 [&_.bg-tag-inverted]:bg-indig6-600/20 [&_.bg-tag-inverted]:text-indigo-950', 'from-indigo-50 via-indigo-100 to-indigo-50'],
		emerald: ['border-emerald-200 text-emerald-900 [&_.bg-tag-inverted]:border-indigo-600/10 [&_.bg-tag-inverted]:bg-emerald-600/20 [&_.bg-tag-inverted]:text-emerald-950', 'from-emerald-50 via-emerald-100 to-emerald-50'],
		yellow: ['border-yellow-200 text-yellow-900 [&_.bg-tag-inverted]:border-indigo-600/10 [&_.bg-tag-inverted]:bg-yellow-700/20 [&_.bg-tag-inverted]:text-yellow-950', 'from-yellow-50 via-yellow-100 to-yellow-50'],
		blue: ['border-blue-200 text-blue-900 [&_.bg-tag-inverted]:border-indigo-600/10 [&_.bg-tag-inverted]:bg-blue-600/20 [&_.bg-tag-inverted]:text-blue-950', 'from-blue-50 via-blue-100 to-blue-50'],
		rose: ['border-rose-200 text-rose-900 [&_.bg-tag-inverted]:border-rose-600/10 [&_.bg-tag-inverted]:bg-rose-600/20 [&_.bg-tag-inverted]:text-rose-950', 'from-rose-50 via-rose-100 to-rose-50'],
		slate: ['border-slate-200 text-slate-900 [&_.bg-tag-inverted]:border-slate-600/10 [&_.bg-tag-inverted]:bg-slate-600/20 [&_.bg-tag-inverted]:text-slate-950', 'from-slate-50 via-slate-100 to-slate-50'],
		orange: ['border-orange-200 text-orange-900 [&_.bg-tag-inverted]:border-orange-600/10 [&_.bg-tag-inverted]:bg-orange-600/20 [&_.bg-tag-inverted]:text-orange-950', 'from-orange-50 via-orange-100 to-orange-50'],
		lime: ['border-lime-200 text-lime-900 [&_.bg-tag-inverted]:border-lime-600/10 [&_.bg-tag-inverted]:bg-lime-600/20 [&_.bg-tag-inverted]:text-lime-950', 'from-lime-50 via-lime-100 to-lime-50']
	});

	return (
		<div className={`${props.className} block group relative bg-gray-50 p-4 rounded-2xl shadow-sm border ${colors[0]} hover:shadow overflow-hidden`} {...props}>
			<div className={`z-0 absolute inset-0 w-[200%] bg-gradient-to-br ${colors[1]} transition-transform transform group-hover:-translate-x-[50%] duration-500`}></div>

			<div className="relative flex flex-col h-full">
				{children}
			</div>
		</div>
	);
}

function ComposerRequire({ children, ...props }) {
	const [copied, setCopied] = useState(false);

	const onClick = (event) => {
		event.preventDefault();

		navigator.clipboard.writeText('composer require ' + children);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<div className={`${props.className} relative font-mono text-xs mb-2 bg-slate-400/10 p-2 rounded-md flex`}>
			<span className="text-slate-500 select-none">$&nbsp;</span>
			<span className="text-slate-500 flex-1">composer require <span className="text-primary-600">{children}</span></span>
			<button className={'m-2 absolute right-0 top-0 flex-shrink-0 w-4 h-4  ' + (copied ? 'text-teal-400' : 'text-slate-400 hover:text-slate-500')} onClick={onClick}>
				{!copied
					? <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" ariaHidden="true" data-slot="icon">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z"/>
					</svg>
					: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" ariaHidden="true" data-slot="icon">
						<path stroke-linecap="round" stroke-linejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75"/>
					</svg>
				}
			</button>
		</div>
	);
}

function Code({ children }) {
	const [copied, setCopied] = useState(false);

	const onClick = (event) => {
		event.preventDefault();

		navigator.clipboard.writeText(children);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<div className="relative font-mono text-xs mb-2 bg-slate-400/10 p-2 rounded-md flex">
			<span className="text-gray-800 flex-1 whitespace-pre-wrap">{children}</span>
			<button className={'m-2 absolute right-0 top-0 flex-shrink-0 w-4 h-4  ' + (copied ? 'text-teal-400' : 'text-slate-400 hover:text-slate-500')} onClick={onClick}>
				{!copied
					? <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" ariaHidden="true" data-slot="icon">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z"/>
					</svg>
					: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" ariaHidden="true" data-slot="icon">
						<path stroke-linecap="round" stroke-linejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75"/>
					</svg>
				}
			</button>
		</div>
	);
}

function GetStartedButton(props) {
	return (
		<a
			{...props}
			className="flex-1  flex items-center justify-between border border-teal-400 bg-teal-300/50 hover:bg-teal-200/50 transition-colors text-teal-950 px-5 py-1.5 rounded-lg font-semibold duration-150"
		>
			<span>Get started</span>
			<svg className="w-5 opacity-25" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" ariaHidden="true" data-slot="icon">
				<path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12h15m0 0-6.75-6.75M19.5 12l-6.75 6.75"/>
			</svg>
		</a>
	);
}

function GitHubButton(props) {
	return (
		<a
			{...props}
			className="flex-1 flex items-center justify-between border bg-white hover:bg-white/50 text-slate-950 px-5 py-1.5 rounded-lg font-semibold"
		>
			<span>GitHub</span>
			<svg className="w-5 opacity-25" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
				<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/>
			</svg>
		</a>
	);
}