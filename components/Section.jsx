import { getColorClasses } from '@/lib/colors';

export function BlurredBackground({
	color,
	src,
}) {
	const colorClass = getColorClasses(color).bg;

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
	const colorClass = getColorClasses(props.color).section;

	return (
		<section {...props} className={`w-full relative ${colorClass} ${props.className}`}>
			<BlurredBackground color={props.color} src={props.backgroundSrc} />

			{props.children}
		</section>
	);
}
