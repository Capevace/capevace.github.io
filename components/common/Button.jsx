import Link from 'next/link';

export default function Button({
  block,
  inverted,
  color,
  leftIcon = <></>,
  rightIcon = <>&nbsp;</>,
  children,
  className = '',
  href,
  internal = false,
  newTab = false,
  ...props
}) {
  let buttonClass = `btn ${className}`;

  if (block) {
    buttonClass += ' btn-block';
  }

  if (inverted) {
    buttonClass += ` bg-button-default text-button-default`;
  } else {
    buttonClass += ` bg-button-inverted text-button-inverted`;
  }

  const contents = (
    <>
      <span>{leftIcon}</span>
      {children}
      <span>{rightIcon}</span>
    </>
  );

  if (href) {
    return internal ? (
      <Link href={href}>
        <a {...props} className={buttonClass}>
          {contents}
        </a>
      </Link>
    ) : (
      <a {...props} href={href} className={buttonClass}>
        {contents}
      </a>
    );
  } else {
    return (
      <button {...props} className={buttonClass}>
        {contents}
      </button>
    );
  }
}
