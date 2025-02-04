import React from "react";
import { useMemo, useState } from "react";
import Input from '@/components/common/Input';
import Link from "next/link";
import { formatDate } from "@/lib/dates";
import Tag from "./common/Tag";
import { Github, Globe, Globe2, Star, StarFill } from "react-bootstrap-icons";

function Software({ }) {
	return (
		<Link
			href={meta.path}
			className="transition-opacity duration-200 hover:opacity-70 flex items-start space-x-5">
			<img src={meta.icon} className="w-20 mb-3" />
			<div className="pt-1">
				<h2 className="text-xl font-semibold mb-1 leading-tight text-slate-800">
					{meta.title}
				</h2>
				<p className="mb-3 text-slate-600">{meta.subtitle}</p>
			</div>
		</Link>
	);
}

export function TimelineItem({ project, index, key, color }) {
	const isLeft = index % 2 === 0;
	const colorNames = ['indigo', 'emerald', 'yellow', 'blue', 'rose', 'slate', 'orange', 'lime'];
	// const color = project.color ?? colorNames[Math.floor(Math.random() * colorNames.length)];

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
		<div className={`grid md:grid-cols-2 gap-x-12`}>
			<div className={`relative col-span-1 ${isLeft ? 'md:col-start-1' : 'md:col-start-2'}`}>
				{project.date && (
					<p className={`px-1 mb-2 font-semibold opacity-30 text-sm w-full`}>
						{project.date === 'now' ? 'At the moment' : new Date(project.date).toLocaleString('en', { month: 'long', year: 'numeric' })}
					</p>
				)}

				<div className="flex gap-2 absolute top-0 right-0">
					{(project.landingPage ?? project.publicUrl) ? (
						<a
							className="opacity-30 hover:opacity-70 transition-opacity"
							href={project.landingPage ?? project.publicUrl}
							target={project.landingPage ? null : '_blank'}
						>
							<Globe2 />
						</a>
					) : null}

					{project.githubUrl ? (
						<a className="opacity-30 hover:opacity-70 transition-opacity" href={project.githubUrl} target="_blank">
							<Github />
						</a>
					) : null}
				</div>

				<a className={`block group relative bg-gray-50 p-4 rounded-2xl shadow-sm border ${colors[0]} hover:shadow overflow-hidden`} href={project.publicUrl ?? project.githubUrl ?? '#' + key}>
					<div className={`z-0 absolute inset-0 w-[200%] bg-gradient-to-br ${colors[1]} transition-transform transform group-hover:-translate-x-[50%] duration-500`}></div>

					<div className="relative">
						<h2 className={`relative font-semibold leading-tight ${(project.description) ? 'mb-1' : 'mb-3'}`}>
							{project.name}
						</h2>

						{project.description && (
							<p className={`${project.technology ? 'mb-3' : ''} opacity-70 text-sm/6`}>{project.description}</p>
						)}

						<div className="flex flex-col lg:flex-row justify-between gap-3 lg:gap-0">
							<div className="flex gap-3 flex-wrap ">
								<Tag color={color} size="small" inverted className="opacity-75 group-hover:opacity-100 transition-opacity border">{project.type}</Tag>

								{project.technology && project.technology.split(', ').map((tech, index) => (
									<Tag key={index} color={color} size="small" inverted className="opacity-75 group-hover:opacity-100 transition-opacity border">{tech}</Tag>
								))}
							</div>
							{project.stars && project.stars > 0 ?
								<div className="flex items-center gap-1 text-xs">
									<StarFill className={'transition-opacity opacity-20 group-hover:opacity-50 ' + forColor({
										indigo: 'text-indigo-800',
										emerald: 'text-emerald-800',
										yellow: 'text-yellow-800',
										blue: 'text-blue-800',
										rose: 'text-rose-800',
										slate: 'text-slate-800',
										orange: 'text-orange-800',
										lime: 'text-lime-800'
									})} />

									<span className={'transition-opacity opacity-50 group-hover:opacity-100 font-semibold ' + forColor({
										indigo: 'text-indigo-800',
										emerald: 'text-emerald-800',
										yellow: 'text-yellow-800',
										blue: 'text-blue-800',
										rose: 'text-rose-800',
										slate: 'text-slate-800',
										orange: 'text-orange-800',
										lime: 'text-lime-800'
									})}>{project.stars} stars</span>
								</div> : null}
						</div>
					</div>
				</a>
			</div>
			{/* <div className="hidden md:block w-0.5 h-full bg-gray-300"></div> */}
		</div>
	);
}

export default function Timeline({ projects }) {
	const [search, setSearch] = useState('');
	const [colorBy, setColorBy] = useState('kind');

	const findColor = (project) => colorBy === 'kind'
		? ({
			App: 'indigo',
			Library: 'emerald',
			Tool: 'yellow',
			'Self Hostable': 'blue',
			'Website': 'rose',
			'Experiment': 'lime',
			'WordPress Plugin': 'orange',
		})[project.type] ?? 'slate'
		: ({
			'JavaScript': 'indigo',
			'TypeScript': 'emerald',
			'Python': 'yellow',
			'PHP': 'blue',
			'HTML': 'rose',
			'CSS': 'lime',
			'Java': 'orange',
			'Ruby': 'slate',
			'Shell': 'indigo',
			'Vue': 'emerald',
			'React': 'yellow',
		})[project.technology?.split(', ')[0]] ?? 'slate';

	const filteredProjects = useMemo(() => {
		const lowerSearch = search.toLowerCase();

		return projects
			.filter((project) => {
				if (project.hidden) return false;

				return (
					project.name.toLowerCase().includes(lowerSearch) ||
					project.description?.toLowerCase().includes(lowerSearch) ||
					project.technology?.toLowerCase().includes(lowerSearch)
				);
			})
			.sort((a, b) => {
				if (a.date === 'now' && b.date !== 'now') return -1;
				if (b.date === 'now' && a.date !== 'now') return 1;

				if (a.date && b.date) {
					return new Date(b.date) - new Date(a.date);
				}

				if (a.date) return -1;
				if (b.date) return 1;

				return 0;
			});
		// return projects.filter((project) => {
		// 	return (
		// 		project.title.toLowerCase().includes(lowerSearch) ||
		// 		project.subtitle.toLowerCase().includes(lowerSearch)
		// 	);
		// });
	}, [search]);

	return (
		<div>
			<form className="flex space-x-5 mb-10">
				<Input
					placeholder="Search for project"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>

				{/* <select className="flex-1 max-w-xs px-3 py-1 rounded-md bg-slate-200 text-slate-700 placeholder:text-slate-600 border border-slate-300 focus:bg-primary-50 focus:outline-primary-500 focus:text-primary-800">
					<option value="">All</option>
					<option value="typescript">TypeScript</option>
				</select> */}
				<div>
					<button
						type="button"
						className={`border ${colorBy === 'kind' ? 'border-primary-300 bg-primary-300 bg-gradient-to-br from-primary-100 to-primary-200 text-primary-800' : 'border-r-none border-slate-300 bg-slate-200 text-slate-700'} px-3 py-1 rounded-l-md`}
						onClick={() => setColorBy('kind')}
					>
						Color by kind
					</button>
					<button
						type="button"
						className={`border ${colorBy === 'tech' ? 'border-primary-300 bg-primary-300 bg-gradient-to-br from-primary-100 to-primary-200 text-primary-800' : 'border-l-none border-slate-300 bg-slate-200 text-slate-700'} px-3 py-1 rounded-r-md`}
						onClick={() => setColorBy('tech')}
					>
						Color by tech
					</button>
				</div>
			</form>

			<section className="relative">
				<div className="absolute left-1/2 transform -translate-x-1/2 h-full border-l border-dashed border-gray-200 hidden md:block "></div>

				<div className="grid gap-10">
					{filteredProjects.map((project, index) => (
						<TimelineItem
							key={project.slug + index}
							project={project}
							index={index}
							color={findColor(project)}
						/>
					))}
				</div>
			</section>
		</div>
	);
}
