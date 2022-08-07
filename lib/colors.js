import { createContext } from 'react';

const SUPPORTED_COLORS = {
	yellow: {
		section: {
			text: 'text-yellow-900',
			bg: 'bg-yellow-400',
		},
		bg: 'section-bg-yellow',
		content: 'content-yellow',
	},
	teal: {
		section: {
			text: 'text-teal-50',
			bg: 'bg-teal-900',
		},
		bg: 'section-bg-teal',
		content: 'content-teal',
	},
	blue: {
		section: {
			text: 'text-blue-50',
			bg: 'bg-blue-900',
		},
		bg: 'section-bg-blue',
		content: 'content-blue',
	},
	violet: {
		section: {
			text: 'text-violet-50',
			bg: 'bg-violet-900',
		},
		bg: 'section-bg-violet',
		content: 'content-violet',
	},
	red: {
		section: {
			text: 'text-red-50',
			bg: 'bg-red-900',
		},
		bg: 'section-bg-red',
		content: 'content-red',
	},
	slate: {
		section: {
			text: 'text-slate-50',
			bg: 'bg-slate-800',
		},
		bg: 'section-bg-slate',
		content: 'content-slate',
	},
};

export function getTheme(color) {
	const classes = SUPPORTED_COLORS[color];

	if (!classes) {
		throw new Error('Unsupported color: ' + color);
	}

	return {
		color: color,
		classes: {
			...classes,
			section: {
				...classes.section,
				all: `${classes.section.text} ${classes.section.bg}`,
			},
		},
	};
}

export const ThemeContext = createContext(getTheme('slate'));
