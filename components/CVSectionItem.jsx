function CVSectionItem({ title, date, role, location, children }) {
	return (
		<div className="mb-4">
			<div className="flex justify-between items-center mb-1">
				<h3 className="font-semibold text-lg">{title}</h3>
				<p className="text-gray-700 text-sm">{date}</p>
			</div>
			{role && <p className="font-medium">{role}</p>}
			{location && (
				<p className="text-gray-500 text-sm mt-1 mb-2">{location}</p>
			)}
			{children}
		</div>
	);
}

export default CVSectionItem;
