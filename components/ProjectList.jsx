export default function ProjectList({ children }) {
	return (
		<div className="content-list">
			<h3 className="mt-5 mb-2 font-medium">Products</h3>
			<ul className="space-y-1 list-disc list-inside ">{children}</ul>
		</div>
	);
}
