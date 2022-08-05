import PageLayout from '@/components/layouts/PageLayout';
import { getAllPosts } from '@/lib/posts';

export default function BlogIndex({ posts }) {
	const meta = {
		title: 'Blog',
		subtitle: 'Things I\'ve been thinking about'
	};
	console.log('posts', posts);
	return <PageLayout meta={meta}>
		{posts.map(post => (<p>{JSON.stringify(post)}</p>))}
	</PageLayout>;
}

export async function getStaticProps({ params }) {
	const posts = await getAllPosts();
	
	return {
		props: {
			posts: posts.map(post => post.frontMatter)
		},
	};
}
