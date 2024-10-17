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
		const projectsPath = path.resolve(__dirname, 'repos.json');
		fs.writeFileSync(projectsPath, JSON.stringify(projects, null, 2));
		console.log('Projects saved to repos.json');
	} catch (error) {
		console.error('Error saving projects to file:', error);
	}
}

// If this file was called directly, run the function
if (require.main === module) {
	saveProjectsToFile();
}