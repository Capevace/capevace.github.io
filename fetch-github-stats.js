import sqlite3 from 'sqlite3';
import { getAllProjectsFromDB } from './generate.mjs';

// https://api.github.com/repos/capevace/BetterPip

const apiToken = process.env.GITHUB_API_TOKEN;

async function getRepo(repo) {
	const res = await fetch(`https://api.github.com/repos/${repo}`, {
		headers: {
			Authorization: `Bearer ${apiToken}`
		}
	});

	if (!res.ok) {
		const body = await res.text();

		console.error(body);
		return null;
		// throw new Error(`Failed to fetch repo: ${res.status}`);
	}

	const data = await res.json();

	return {
		description: data.description,
		stars: data.stargazers_count,
		license: data.license?.spdx_id ?? 'None',
		size: data.size,
		homepage: data.homepage,
		public: data.visibility === 'public',
		archived: data.archived,
		language: data.language,
	}
}

async function main() {
	const db = new sqlite3.Database('./stuff.sqlite');
	
	const rows = await getAllProjectsFromDB();

	for (const row of rows.filter(row => row.githubUrl !== null)) {
		console.log(`Fetching ${row.name}...`);

		const repo = row.githubUrl.split('github.com/')[1];
		const data = await getRepo(repo);


		if (!data) {
			continue;
		}

		console.log(data);

		await db.run(
			`UPDATE repos SET stars = ?, archived = ? WHERE name = ?`,
			[
				data.stars,
				data.archived,
				row.name
			]
		);
	}
}

main();