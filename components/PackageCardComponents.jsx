import { useState } from "react";
import SyntaxHighlighter from 'react-syntax-highlighter'



export function Library({ color, children, className, ...props }) {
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
        <div className={`${className} w-full block group relative bg-gray-50 p-4 rounded-2xl shadow-sm border ${colors[0]} hover:shadow overflow-hidden`} {...props}>
            <div className={`z-0 absolute inset-0 w-[200%] bg-gradient-to-br ${colors[1]} transition-transform transform group-hover:-translate-x-[50%] duration-500`}></div>
            <div className="relative flex flex-col h-full">
                {children}
            </div>
        </div>
    );
}

export function CommandPrompt({ children, copy = null, ...props }) {
    const [copied, setCopied] = useState(false);

    const onClick = (event) => {
        event.preventDefault();
        navigator.clipboard.writeText(copy ?? children);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className={`${props.className} relative font-mono text-[0.7rem] mb-2 bg-slate-400/10 p-2 pt-3 rounded-md flex shadow-inner border border-slate-100`}>
			<div className="flex items-center gap-[0.1rem] absolute top-0 left-0 right-0 h-1.5 bg-gray-300 rounded-t opacity-50 group-hover:opacity-100 transition-opacity">
				<div className="ml-1 w-[0.2rem] h-[0.2rem] rounded-full bg-rose-500 border-[0.001rem] border-rose-600 opacity-90"></div>
				<div className="w-[0.2rem] h-[0.2rem] rounded-full bg-yellow-500 border-[0.001rem] border-yellow-600"></div>
				<div className="w-[0.2rem] h-[0.2rem] rounded-full bg-teal-500 border-[0.001rem] border-teal-600 opacity-90"></div>
			</div>
            <span className="text-slate-500 select-none">$&nbsp;</span>
            <span className="text-slate-500 flex-1">{children}</span>
            <CopyButton copied={copied} onClick={onClick} className="mt-3" />
        </div>
    );
}

export function ComposerRequire({ children, ...props }) {
    const [copied, setCopied] = useState(false);

    const onClick = (event) => {
        event.preventDefault();
        navigator.clipboard.writeText('composer require ' + children);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <CommandPrompt {...props}>
			composer require <span className="text-primary-600">{children}</span>
		</CommandPrompt>
    );
}


export function Code({ children, copyable = true, ...props }) {
    const [copied, setCopied] = useState(false);

    const onClick = (event) => {
        event.preventDefault();
        navigator.clipboard.writeText(children);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };


    return (
        <div {...props} className={'relative font-mono text-[0.6rem] mb-2 bg-slate-400/10 p-2 rounded-md flex ' + props.className}>
            <SyntaxHighlighter
                language="php"
                codeTagProps={{ style: { fontSize: '0.6rem' } }}
                className="flex-1 !bg-transparent"
            >
                {children}
            </SyntaxHighlighter>
            {/*<span className="text-gray-800 flex-1 whitespace-pre-wrap">{children}</span>*/}

			{copyable && <CopyButton copied={copied} onClick={onClick} />}
        </div>
    );
}

export function Screenshot({ src, alt, ...props }) {
    return (
        <div className="mt-4">
            <img src={src} alt={alt} className="rounded-lg shadow-md" {...props} />
        </div>
    );
}

function CopyButton({ copied, onClick, className }) {
    return (
        <button className={className + ' m-2 absolute right-0 top-0 flex-shrink-0 w-4 h-4 ' + (copied ? 'text-teal-400' : 'text-slate-400 hover:text-slate-500')} onClick={onClick}>
            {!copied
                ? <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z"/>
                </svg>
                : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75"/>
                </svg>
            }
        </button>
    );
}

export function GetStartedButton(props) {
    return (
        <a
            {...props}
            className="flex-1 flex items-center justify-center gap-2 hover:gap-3 border border-primary-300 bg-primary-100 shadow-sm bg-opacity-20 hover:bg-primary-50 hover:bg-opacity-50  text-primary-950 px-5 py-1.5 rounded-lg font-semibold duration-150 transition-all"
        >
            <span>Get started</span>
            <svg className="w-5 opacity-40" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true" data-slot="icon">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12h15m0 0-6.75-6.75M19.5 12l-6.75 6.75"/>
            </svg>
        </a>
    );
}

export function GitHubButton(props) {
    return (
        <a
            {...props}
            className=" shadow-sm flex-1 flex items-center justify-center  border bg-white hover:bg-white/50 text-slate-950 px-5 py-1.5 rounded-lg font-semibold gap-2 hover:gap-3 duration-150 transition-all"
        >
            <span>GitHub</span>
            <svg className="w-5 opacity-25" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/>
            </svg>
        </a>
    );
}

export function FeatureList({children, padded = true, ...props}) {
	return (
		<ul {...props} className={`list-disc list-inside ${padded ? 'pl-5' : 'pl-5 lg:pl-0'} font-medium flex flex-col gap-3 ${props.className}`}>
			{children}
		</ul>
	);
}

export function FeatureListItem({children, align = 'items-center', ...props}) {
	return (
		<li {...props} className={`flex ${align} gap-4 ${props.className}`}>
			{children}
		</li>
	);
}

export function EmojiIcon({children}) {
	return (
		<span className="text-2xl">{children}</span>
	);
}