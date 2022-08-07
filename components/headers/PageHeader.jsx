import { formatDate } from '@/lib/dates';
import Navbar from '@/components/Navbar';
import Section from '@/components/Section';

export default function PageHeader(props) {
	const { title, subtitle, date, readingDuration } = props;

	return (
		<Section className="px-6 md:px-14 pt-8 pb-10 md:pb-20">
			<Navbar />

			<div className="mx-auto w-full max-w-2xl relative md:text-center md:px-10 pt-5 md:py-4">
				<h1 className="font-bold text-3xl md:text-5xl mb-2 md:mb-8">
					{title}
				</h1>
				{subtitle && (
					<h2 className="font-bold text-2xl md:text-3xl opacity-60 mb-8">
						{subtitle}
					</h2>
				)}
			</div>
		</Section>
	);
}
