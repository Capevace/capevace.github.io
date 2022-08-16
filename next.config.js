/** @type {import('next').NextConfig} */
const { frontmatterPlugin } = require('./lib/frontmatter');
const mdx = require('@next/mdx');
const mdxPrism = require('mdx-prism');

module.exports = async () => {
	const gfm = await import('remark-gfm');

	const withMDX = mdx({
		extension: /\.mdx?$/,
		options: {
			gfm: true,
			remarkPlugins: [frontmatterPlugin, gfm],
			rehypePlugins: [mdxPrism]
			// If you use `MDXProvider`, uncomment the following line.
			// providerImportSource: "@mdx-js/react",
		}
	});

	return withMDX({
		// Append the default value with md extensions
		pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
		reactStrictMode: true,
		trailingSlash: true,
		experimental: {
			images: {
				unoptimized: true
			}
		},
		poweredByHeader: false
	});
};
