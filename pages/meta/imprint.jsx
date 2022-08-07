import PageLayout from '@/components/layouts/PageLayout';
import { formatDate } from '@/lib/dates';

import Link from 'next/link';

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

export default function ImprintPage({ posts }) {
	const pageMeta = {
		title: 'Imprint',
		subtitle: 'The legal stuff',
		color: 'slate',
	};

	return (
		<PageLayout meta={pageMeta}>
			<div className="flex flex-col gap-8">Henlo</div>
		</PageLayout>
	);
}
