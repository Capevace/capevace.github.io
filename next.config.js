/** @type {import('next').NextConfig} */
const { frontmatterPlugin } = require('./lib/frontmatter');

const withMDX = require('@next/mdx')({
	extension: /\.mdx?$/,
	options: {
		remarkPlugins: [frontmatterPlugin],
		rehypePlugins: [],
		// If you use `MDXProvider`, uncomment the following line.
		// providerImportSource: "@mdx-js/react",
	},
});

module.exports = withMDX({
	// Append the default value with md extensions
	pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
	reactStrictMode: true,
	experimental: {
		images: {
			unoptimized: true,
		},
	},
});
