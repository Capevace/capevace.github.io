export default function Input({ className, type = 'text', ...props }) {
	return (
		<input
			type={type}
			className={`flex-1 px-3 py-1 rounded-md bg-slate-200 text-slate-700 placeholder:text-slate-400 border border-slate-300 focus:bg-primary-50 focus:outline-primary-500 focus:text-primary-800 focus:placeholder:text-primary-400 ${className}`}
			{...props}
		/>
	);
}
