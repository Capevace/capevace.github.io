import { getAllPosts } from '@/lib/posts';
import { formatDate } from '@/lib/dates';

import Link from 'next/link';
import PageLayout from '@/components/layouts/PageLayout';
import BlankSection from '@/components/sections/BlankSection';

function BlogPost({ meta }) {
	const date = meta.date ? formatDate(new Date(meta.date)) : null;

	return (
        (<Link
            href="/blog/hello-world"
            className="transition-opacity duration-200 hover:opacity-70">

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

        </Link>)
    );
}

export default function BlogIndex({ posts }) {
	const pageMeta = {
		title: 'Blog',
		subtitle: "Things I've been thinking about"
	};

	return (
		<PageLayout meta={pageMeta} customContent>
			<BlankSection>
				<div className="flex flex-col gap-8 mx-auto max-w-3xl">
					{posts.map((postMeta) => (
						<BlogPost meta={postMeta} key={postMeta.title} />
					))}
				</div>
			</BlankSection>
		</PageLayout>
	);
}

export async function getStaticProps({ params }) {
	const posts = await getAllPosts();

	return {
		props: {
			posts: posts.map((post) => post.frontMatter)
		}
	};
}
