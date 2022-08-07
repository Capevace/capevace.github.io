import { getColorClasses, getTheme } from '@/lib/colors';
import useTheme from '@/lib/hooks/use-theme';

export function BlurredBackground({ color, src }) {
	const theme = useTheme(color);
	const colorClass = theme.classes.bg;

	return (
		<div
			className={`section-bg ${colorClass}`}
			style={{
				backgroundImage: `url(${src ?? '/images/bildschirm-bg.jpg'})`,
			}}
		/>
	);
}

export default function Section(props) {
	const theme = useTheme(props.color);
	const colorClass = theme.classes.section.all;
	const SectionTag = props.tag ?? 'section';

	return (
		<SectionTag
			{...props}
			className={`w-full relative ${colorClass} ${props.className}`}
		>
			<BlurredBackground color={theme.color} src={props.backgroundSrc} />

			{props.children}
		</SectionTag>
	);
}
