function getTagClass({ size, subtle, inverted }, customClassName) {
	let tagClass = `${customClassName} `;

	switch (size) {
		case 'large':
			tagClass += `px-5 py-1 text-lg rounded-2xl `;
		case 'base':
		default:
			tagClass += `px-2 py-1 
				text-sm 
				rounded-full 
			`;
	}

	if (subtle) {
		tagClass += ` 
			opacity-90 hover:opacity-100 
			transition duration-200
		`;
	}

	if (inverted) {
		tagClass += ` bg-tag-inverted text-tag-inverted`;
	} else {
		tagClass += ` bg-tag-default text-tag-default`;
	}

	return tagClass;
}

export default function Tag({
	subtle,
	inverted,
	size = 'base',
	leftIcon = <>&nbsp;</>,
	rightIcon = <>&nbsp;</>,
	children,
	className = '',
	...props
}) {
	const tagClass = getTagClass(
		{
			size,
			subtle,
			inverted
		},
		className
	);

	return (
		<tag className={tagClass}>
			<span>{leftIcon}</span>
			{children}
			<span>{rightIcon}</span>
		</tag>
	);
}
