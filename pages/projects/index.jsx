import PageLayout from '@/components/layouts/PageLayout';
import { getAllPosts } from '@/lib/posts';
import { formatDate } from '@/lib/dates';

import Link from 'next/link';
import TextContent from '@/components/layouts/TextContent';
import ListmateSection from '@/components/sections/Listmate';
import Head from '@/components/layouts/Head';

function Software({ meta }) {
	const date = meta.date ? formatDate(new Date(meta.date)) : null;

	return (
		<Link href="/blog/hello-world">
			<a className="transition-opacity duration-200 hover:opacity-70">
				<h2 className="text-3xl font-semibold mb-3 leading-tight">
					{meta.title}
				</h2>
				<div className="flex w-full items-center justify-between mb-6 gap-4">
					<date className="font-semibold text-slate-500">{date}</date>
					<tags>
						<tag className="tag bg-slate-200 font-mono text-xs rounded-lg py-px px-2">
							Open-Source
						</tag>
					</tags>
				</div>
			</a>
		</Link>
	);
}

export default function ProjectsIndex({ posts }) {
	const pageMeta = {
		title: 'Projects',
		subtitle: "Things I've made",
		color: 'slate',
	};

	return (
		<PageLayout meta={pageMeta}>
			<Head title={'Projects'} />

			<TextContent>In my time as bla</TextContent>
			<ListmateSection />
		</PageLayout>
	);
}

export async function getStaticProps({ params }) {
	const posts = await getAllPosts();

	return {
		props: {
			posts: posts.map((post) => post.frontMatter),
		},
	};
}
