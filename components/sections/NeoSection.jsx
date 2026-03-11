import Card from "@/components/Card";

export default function NeoSection({
	className,
	title,
	subtitle,
	tags = [],
	image,
	children,
}) {
	const ImageComponent =
		typeof image === "string" ? (
			<img
				className="w-full"
				src={image}
				loading="lazy"
			/>
		) : (
			image
		);

	return (
		<section className={`w-full bg-brand-bg px-6 md:px-14 py-12 md:py-16 ${className}`}>
			<div className="max-w-4xl mx-auto">
				<Card>
					<div className="p-6 md:p-10">
						<div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
							<div className="lg:w-1/2">
								{title && (
									<div className="mb-4">
										{typeof title === 'string' ? (
											<h2 className="font-serif font-medium text-2xl md:text-3xl text-brand-text">
												{title}
											</h2>
										) : (
											title
										)}
									</div>
								)}

								{subtitle && (
									<p className="font-sans text-brand-text-secondary mb-6">
										{subtitle}
									</p>
								)}

								<div className="font-sans text-brand-text-secondary leading-relaxed">
									{children}
								</div>
							</div>

							<div className="lg:w-1/2">
								{image && (
									<Card className="overflow-hidden">
										<div className="p-0">
											{ImageComponent}
										</div>
									</Card>
								)}
							</div>
						</div>
					</div>
				</Card>
			</div>
		</section>
	);
}
