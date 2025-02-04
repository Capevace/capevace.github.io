import BaseHeader from '@/components/headers/BaseHeader';

export function Features({ title, className = '', children }) {
	return (
		<>
			<h2
				className={`mb-1 font-semibold max-w-none md:max-w-sm xl:max-w-md text-section-alt ${className}`}
			>
				{title ?? 'Features'}
			</h2>
			<div
				className={`text-2xl mb-10 max-w-none md:max-w-sm xl:max-w-md text-section`}
			>
				{children}
			</div>
		</>
	);
}

export default function NormalProjectHeader({
	meta = {},
	featuresHeading,
	features,
	imageSrc,
	imageClassName,
	children,
	aside = null
}) {
	return (
		<BaseHeader className="pb-10 md:pb-32">
			<div className="max-w-6xl mx-auto px-5 sm:px-10 pt-10 relative flex flex-col-reverse md:flex-row">
				<div className="flex-1 mb-10">
					<h1
						className={`text-3xl font-bold mb-2 max-w-none md:max-w-sm xl:max-w-md text-section`}
					>
						{meta.title}
					</h1>
					<p
						className={`block font-semibold text-2xl mb-10 max-w-none md:max-w-sm xl:max-w-md text-section-alt`}
					>
						{meta.subtitle}
					</p>

					{features && (
						<Features
							title={featuresHeading}
							children={features}
							className="mb-1"
						/>
					)}

					<div className="max-w-md">{children}</div>
				</div>
				{imageSrc && (
					<div className="md:mb-0 md:w-1/3 overflow-visible">
						<img
							loading='lazy'
							className={`md:absolute drop-shadow-2xl transition duration-2500 ease-out md:-translate-x-20 lg:-translate-x-1/4 screenshot-fade w-[800px] rounded-lg ${imageClassName}`}
							src={imageSrc}
						/>
					</div>
				)}
				{aside}
			</div>
		</BaseHeader>
	);
}
