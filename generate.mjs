import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';

export async function getAllProjectsFromDB() {
	// Get all projects from the database at 
	const dbPath = path.resolve(__dirname, './stuff.sqlite');
	const db = new sqlite3.Database(dbPath);

	return new Promise((resolve, reject) => {
		db.all('SELECT * FROM repos', (err, rows) => {
			if (err) {
				reject(err);
			}

			resolve(rows);
		});
	});
}
export async function saveProjectsToFile() {
	try {
		const projects = await getAllProjectsFromDB();

		const json = JSON.stringify(projects, null, 2);
		const contents = `export default ${json}`;

		const projectsPath = path.resolve(__dirname, 'repos.js');
		fs.writeFileSync(projectsPath, contents);
		console.log('Projects saved to repos.js');
	} catch (error) {
		console.error('Error saving projects to file:', error);
	}
}

// If this file was called directly, run the function
if (require.main === module) {
	saveProjectsToFile();
}