export default function FeatureBox({ title, icon, children }) {
	return (
		<div className="not-content flex-1">
			<figure className="flex justify-center fill-current text-primary-500 mb-10">
				{icon}
			</figure>
			<h2 className="font-semibold text-xl text-slate-900 mb-2">
				{title}
			</h2>
			<div className="text-base text-justisfy hyphens-auto leading-relaxed text-slate-600">
				{children}
			</div>
		</div>
	);
}
