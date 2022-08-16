import { createContext } from 'react';
import SUPPORTED_COLORS from '@/styles/supported-colors';

export function getTheme(color) {
	if (!SUPPORTED_COLORS.includes(color)) {
		throw new Error('Unsupported color: ' + color);
	}

	return {
		color: color
	};
}

export const ThemeContext = createContext(getTheme('slate'));
