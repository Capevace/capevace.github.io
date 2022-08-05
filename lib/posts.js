import fs from 'fs/promises';
import path from 'path';
import { parseFrontmatter } from './frontmatter';

const POSTS_DIR = path.resolve(process.cwd(), './pages/blog');

function cleanSlug(slug) {
	return slug.replace(/\.md$/, '').replace(/\.mdx$/, '');
}

export async function getPostSlugs() {
	const slugs = await fs.readdir(POSTS_DIR);

	return slugs.filter((slug) => slug !== 'index.jsx');
}

export async function getPostBySlug(rawSlug) {
	const slug = cleanSlug(rawSlug);
	const fullPath = path.join(POSTS_DIR, rawSlug);

	const fileContents = await fs.readFile(fullPath, 'utf8');
	return parseFrontmatter(fileContents);
}

export async function getAllPosts() {
	const slugs = await getPostSlugs();
	const postPromises = slugs.map((slug) => getPostBySlug(slug));

	// sort posts by date in descending order
	const posts = (await Promise.all(postPromises)).sort((post1, post2) =>
		post1.date > post2.date ? -1 : 1
	);

	return posts;
}
