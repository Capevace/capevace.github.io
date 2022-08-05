import { formatDate } from '@/lib/dates';
import Navbar from '@/components/Navbar';
import Section from '@/components/Section';

export default function BlogHeader(props) {
	const {
		title, 
		subtitle, 
		date, 
		readingDuration,
		color = 'teal'
	} = props;

	return (
		<Section color={color} className="px-14 pt-8 pb-36">
			<Navbar />

			<div className="mx-auto w-full max-w-2xl relative md:text-center md:px-10 md:pt-20">
				<h1 className="font-bold text-3xl md:text-4xl mb-4">
					{title}
				</h1>
				{subtitle && (
					<h2 className="font-bold text-2xl opacity-60 mb-8">
						{subtitle}
					</h2>
				)}
				<div className="flex gap-3 justify-center opacity-60 font-semibold">
					{date && <p>{formatDate(date)}</p>}
					
					{readingDuration && <p>{readingDuration}</p>}
				</div>
			</div>
		</Section>
	);
}