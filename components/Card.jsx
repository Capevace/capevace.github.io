import React from 'react';

export default function Card({ children, className = '' }) {
	return (
		<div className={`neo-card ${className}`}>
			<div className="neo-card-shadow"></div>
			<div className="neo-card-content">
				{children}
			</div>
		</div>
	);
}
