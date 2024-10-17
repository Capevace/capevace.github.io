import useFakeTerminal, { SPACE } from '@/lib/hooks/use-fake-terminal';
import { useMemo } from 'react';

export { SPACE, CURSOR } from '@/lib/hooks/use-fake-terminal';

function TextPart({ text }) {
	// <b> is supported, however we may need to add closing tags, if they've not been reached yet
	const isBold = text.includes('<bold>');

	const fixedText = useMemo(() => {
		return text.replace(/\<bold\>/g, '');
	}, [text]);

	return (
		<tspan
			x="0"
			dy="1.2em"
			className={isBold ? 'font-bold' : ''}
			dangerouslySetInnerHTML={{
				__html: fixedText === '' ? SPACE : fixedText
			}}
		></tspan>
	);
}

export default function Macintosh({ animation, className }) {
	const [text, image] = useFakeTerminal(animation);

	return (
		<figure
			className={`${className ?? ''} relative`}
			style={{ perspective: '2580px' }}
		>
			{/* Macintosh image */}
			<img
				src="/images/macintosh.webp"
				className="w-full filter grayscale-[0.6]"
			/>

			{/* Screen content */}
			<svg
				className="absolute inset-0 font-mono fill-current text-green-300"
				viewBox="30 0 165 152"
				style={{
					width: '36.6%',
					height: '33%',
					transform:
						'translate(164%, 45%) rotateY(40deg) rotateZ(-6deg) rotateX(0deg)'
				}}
			>
				<g>
					<text x="0" y="0">
						{text.split('\n').map((textPart, i) => (
							<TextPart
								key={textPart + String(i)}
								text={textPart}
							/>
						))}
					</text>
				</g>
			</svg>

			<img
				src="/images/screen_1.png"
				className="absolute inset-0 w-[28.6%]"
				style={{
					transform: 'translate(219%, 35%)',
					opacity: image === 'profile-pic' ? 1 : 0
				}}
			/>
		</figure>
	);
}
