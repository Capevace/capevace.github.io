import { formatDate } from '@/lib/dates';
import Navbar from '@/components/Navbar';
import BaseHeader from '@/components/headers/BaseHeader';
import { CalendarWeek, ClockHistory } from 'react-bootstrap-icons';

function PostStat({ icon, value, children }) {
	return (
		<div className="flex items-center space-x-3">
			<figure>{icon}</figure>
			<p>{value ?? children}</p>
		</div>
	);
}

export default function BlogHeader({ title, subtitle, date, readingDuration }) {
	return (
		<BaseHeader className="pb-20 md:pb-36">
			<div className="mx-auto w-full max-w-4xl relative md:text-left pt-5 md:pt-20">
				<h1 className="font-bold text-3xl md:text-5xl mb-4 !leading-tight">
					{title}
				</h1>
				{subtitle && (
					<h2 className="font-bold text-2xl md:text-3xl text-violet-300 mb-12">
						{subtitle}
					</h2>
				)}
				<div className="flex space-x-8 text-violet-300 font-semibold">
					{date && (
						<PostStat
							icon={<CalendarWeek size={20} />}
							value={formatDate(date)}
						/>
					)}

					{readingDuration && (
						<PostStat
							icon={<ClockHistory size={20} />}
							value={readingDuration}
						/>
					)}
				</div>
			</div>
		</BaseHeader>
	);
}
