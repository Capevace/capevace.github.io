export const SUPPORTED_COLORS = {
	'yellow': {
		section: 'section-yellow', 
		bg: 'section-bg-yellow', 
		content: 'content-yellow'
	},
	'teal': {
		section: 'section-teal', 
		bg: 'section-bg-teal', 
		content: 'content-teal'
	},
	'blue': {
		section: 'section-blue', 
		bg: 'section-bg-blue', 
		content: 'content-blue'
	},
	'violet': {
		section: 'section-violet', 
		bg: 'section-bg-violet', 
		content: 'content-violet'
	},
};

export function getColorClasses(color) {
	const classes = SUPPORTED_COLORS[color];

	if (!classes) {
		throw new Error('Unsupported color: ' + color);
	}

	return classes;
}