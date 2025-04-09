function CVSectionItem({ title, date, subtitle, children }) {
	return (
		<div className="mb-4">
			<div className="flex justify-between items-center mb-1">
				<h3 className="font-semibold text-lg">{title}</h3>
				<p className="text-gray-700 text-sm">{date}</p>
			</div>
			{subtitle && (
				<p className="text-gray-500 font-semibold mt-1 mb-2">
					{subtitle}
				</p>
			)}
			{children}
		</div>
	);
}

export default CVSectionItem;
