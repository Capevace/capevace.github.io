import PageLayout from '@/components/layouts/PageLayout';
import Head from '@/components/layouts/Head';
import Tag from '@/components/common/Tag';
import ListmateSection from '@/components/sections/ListmateSection';
import Input from '@/components/common/Input';

import Image from 'next/image';
import Link from 'next/link';
import { formatDate } from '@/lib/dates';
import { getAllPosts } from '@/lib/posts';
import BlankSection from '@/components/sections/BlankSection';

import alpacaIcon from '../../public/images/projects/alpaca/icon.png';
import bildschirmIcon from '../../public/images/projects/bildschirm/icon.png';
import clippoIcon from '../../public/images/projects/clippo/icon.png';
import convertGuruIcon from '../../public/images/projects/convert-guru/icon.png';
import hotspotBypassIcon from '../../public/images/projects/hotspot-bypass/icon.png';
import shippingTrackerIcon from '../../public/images/projects/wc-shipping-tracker/icon.png';
import { useMemo, useState } from 'react';

const ICONS = [
	alpacaIcon,
	bildschirmIcon,
	clippoIcon,
	convertGuruIcon,
	hotspotBypassIcon,
	shippingTrackerIcon
];

function Software({ meta }) {
	return (
		<Link href={meta.path}>
			<a className="transition-opacity duration-200 hover:opacity-70 flex items-start space-x-5">
				<img src={meta.icon} className="w-20 mb-3" />
				<div className="pt-1">
					<h2 className="text-xl font-semibold mb-1 leading-tight text-slate-800">
						{meta.title}
					</h2>
					<p className="mb-3 text-slate-600">{meta.subtitle}</p>
					{/* <div className="flex w-full items-center justify-between mb-6 gap-4 ">
						<tags>
							<Tag inverted>Open-Source</Tag>
						</tags>
					</div> */}
				</div>
			</a>
		</Link>
	);
}

export default function ProjectsIndex({ projects }) {
	const pageMeta = {
		title: 'Projects',
		subtitle: "Things I've made",
		color: 'violet'
	};

	const [search, setSearch] = useState('');

	const filteredProjects = useMemo(() => {
		const lowerSearch = search.toLowerCase();

		return projects.filter((project) => {
			return (
				project.title.toLowerCase().includes(lowerSearch) ||
				project.subtitle.toLowerCase().includes(lowerSearch)
			);
		});
	}, [search]);

	return (
		<PageLayout meta={pageMeta}>
			<Head title={'Projects'} />

			<BlankSection contentClassName="max-w-4xl mx-auto">
				<div>
					<form className="flex space-x-5 mb-10">
						<Input
							placeholder="Search for project"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>

						<select className="flex-1 max-w-xs px-3 py-1 rounded-md bg-slate-200 text-slate-700 placeholder:text-slate-600 border border-slate-300 focus:bg-primary-50 focus:outline-primary-500 focus:text-primary-800">
							<option value="">All</option>
							<option value="typescript">TypeScript</option>
						</select>
					</form>

					<section className="grid md:grid-cols-2 gap-10">
						{filteredProjects.map((project, index) => (
							<Software
								key={project.slug + index}
								meta={project}
							/>
						))}
					</section>
				</div>
			</BlankSection>
		</PageLayout>
	);
}

export async function getStaticProps({ params }) {
	const projects = await getAllPosts('projects');

	return {
		props: {
			projects: projects.map((post) => post.frontMatter)
		}
	};
}
