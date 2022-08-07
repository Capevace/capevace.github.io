import { formatDate } from '@/lib/dates';
import Navbar from '@/components/Navbar';
import Section from '@/components/Section';

export default function BlogHeader(props) {
	const { title, subtitle, date, readingDuration } = props;

	return (
		<Section className="px-6 md:px-14 pt-8 pb-20 md:pb-36">
			<Navbar />

			<div className="mx-auto w-full max-w-4xl relative md:text-center md:px-10 pt-5 md:pt-20">
				<h1 className="font-bold text-3xl md:text-5xl mb-4 !leading-tight">
					{title}
				</h1>
				{subtitle && (
					<h2 className="font-bold text-2xl md:text-3xl opacity-60 mb-12">
						{subtitle}
					</h2>
				)}
				<div className="flex gap-3 md:justify-center opacity-60 font-semibold">
					{date && <p>{formatDate(date)}</p>}

					{readingDuration && <p>{readingDuration}</p>}
				</div>
			</div>
		</Section>
	);
}
