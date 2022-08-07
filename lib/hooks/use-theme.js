import { useContext } from 'react';
import { getTheme, ThemeContext } from '@/lib/colors';

export default function useTheme(colorOverride) {
	if (colorOverride) return getTheme(colorOverride);

	return useContext(ThemeContext);
}
