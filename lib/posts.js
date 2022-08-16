import fs from 'fs/promises';
import path from 'path';
import { parseFrontmatter } from './frontmatter';

let CNAME = null;

async function getCNAME() {
	if (CNAME) return CNAME;

	CNAME = fs.readFile(path.resolve(process.cwd(), 'CNAME'), 'utf8');

	return CNAME;
}

function cleanSlug(slug) {
	return slug.replace(/\.md$/, '').replace(/\.mdx$/, '');
}

export async function getPostSlugs(type) {
	const dir = path.resolve(process.cwd(), `./pages/${type}`);

	const slugs = await fs.readdir(dir);

	return slugs.filter((slug) => slug !== 'index.jsx');
}

export async function getPostBySlug(rawSlug, type) {
	const dir = path.resolve(process.cwd(), `./pages/${type}`);

	const slug = cleanSlug(rawSlug);
	const fullPath = path.join(dir, rawSlug);

	const fileContents = await fs.readFile(fullPath, 'utf8');
	const { frontMatter, content } = parseFrontmatter(fileContents);

	return {
		frontMatter: {
			...frontMatter,
			slug: slug,
			path: `/${type}/${slug}`,
			canonical: `https://${await getCNAME()}/${type}/${slug}`,
			icon: `/images/${type}/${slug}/${frontMatter.icon ?? 'icon.png'}`
		},
		content
	};
}

export async function getAllPosts(type = 'blog') {
	const slugs = await getPostSlugs(type);
	const postPromises = slugs.map((slug) => getPostBySlug(slug, type));

	// sort posts by date in descending order
	const posts = (await Promise.all(postPromises)).sort((post1, post2) =>
		post1.date > post2.date ? -1 : 1
	);

	return posts;
}
