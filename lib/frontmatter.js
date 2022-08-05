const matter = require('gray-matter');
const readingTime = require('reading-time');
const { valueToEstree } = require('estree-util-value-to-estree');


function parseFrontmatter(fileContents) {
	// we will get the frontMatter using `gray-matter`
	let { data: frontMatter, content } = matter(fileContents);
	// the frontMatter holds the json object of the frontmatter
	// the content holds the text of markdown except frontmatter

	// we can do whatever we want with the frontmatter
	// like, adding the time to read, formatting the date to display,
	// adding a short description using the content
	const { text } = readingTime(content);
	frontMatter.timeToRead = text;

	return { frontMatter, content };
}

function frontmatterPlugin() {
	/**
	 * This is a plugin for remark in mdx.
	 * This should be a function that may take some options and
	 * should return a function with the following signature
	 * @param tree - the MDXAST
	 * @param file - the file node
	 * @return void - it should mutate the tree if needed
	 */
	return (tree, file) => {
		const { frontMatter, content } = parseFrontmatter(file.value);

		// tree.children.unshift({
		// 	type: 'export',
		// 	value: `export const meta = ${JSON.stringify(frontMatter)}`,
		// });

		tree.children.unshift({
			type: 'mdxjsEsm',
			data: {
				estree: {
					type: 'Program',
					sourceType: 'module',
					body: [
						{
							type: 'ExportNamedDeclaration',
							source: null,
							specifiers: [],
							declaration: {
								type: 'VariableDeclaration',
								kind: 'const',
								declarations: [
									{
										type: 'VariableDeclarator',
										id: { type: 'Identifier', name: 'meta' },
										init: valueToEstree(frontMatter),
									},
								],
							},
						},
					],
				},
			},
		});


		// now `frontMatter` will be available to use in our codebase
		// we essentically changed the frontmatter of yml form to a
		// constant and exported it

		// now we need to remove the frontmatter from the tree
		// because it has already been processed by mdx and nodes
		// have beed created for it assuming it was a markdown content
		//
		// remove the thematicBreak "<hr />" to first heading
		// --- => thematicBreak
		// title: this
		// date: 2020-12-12 => becomes heading
		// ---
		console.log(tree, tree.children);
		if (tree.children[1].type === 'thematicBreak') {
			const firstHeadingIndex = tree.children.findIndex(
				(t) => t.type === 'heading'
			);
			if (firstHeadingIndex !== -1) {
				// we will mutate the tree.children by removing these nodes
				tree.children.splice(1, firstHeadingIndex);
			}
		}
	};
};

module.exports = {
	parseFrontmatter,
	frontmatterPlugin
};