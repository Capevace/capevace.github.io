import Navbar from '@/components/Navbar';
import BaseHeader from '@/components/headers/BaseHeader';

export default function PageHeader({ title, subtitle }) {
	return (
		<BaseHeader className="pb-10 md:pb-20">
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
		</BaseHeader>
	);
}
