import { getColorClasses, getTheme, ThemeContext } from '@/lib/colors';
import useTheme from '@/lib/hooks/use-theme';

export function BlurredBackground({ src, className = '' }) {
	return (
		<div
			className={`absolute inset-0 bg-transparent bg-top transform transition-opacity duration-[2500ms] ease-out filter-section-bg ${className}`}
			style={{
				backgroundImage: `url(${src ?? '/images/bildschirm-bg.jpg'})`
			}}
		/>
	);
}

export default function Section(props) {
	const theme = useTheme(props.color);
	const SectionTag = props.tag ?? 'section';

	return (
		<ThemeContext.Provider value={theme}>
			<SectionTag
				{...props}
				className={`w-full relative bg-section text-section theme-${theme.color} ${props.className}`}
			>
				<BlurredBackground src={props.backgroundSrc} />

				{props.children}
			</SectionTag>
		</ThemeContext.Provider>
	);
}
