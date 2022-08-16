import Navbar from '@/components/Navbar';
import Section from '@/components/Section';

export default function BaseHeader({ className, children }) {
	return (
		<Section className={`px-6 md:px-14 pt-8 ${className}`}>
			<Navbar />

			{children}
		</Section>
	);
}
