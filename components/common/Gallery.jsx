import { Carousel } from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';

import Section, { BlurredBackground } from '../Section';

export default function Gallery({ images, onDragStart }) {
	const items = images.map((item) => (
		<a
			href={item.src}
			className="inline-block rounded-md overflow-hidden"
			key={item.src}
		>
			<img
				src={item.src}
				role="presentation "
				className="max-h-[50rem]"
				loading="lazy"
			/>
		</a>
	));

	// const staticMarkup = ReactDOM.renderToStaticMarkup(items);
	// console.log(staticMarkup);
	return (
		<Section className="relative clip-wave md:pt-36 md:pb-28 pt-16 pb-10 px-5 max-h-[1700px]">
			<Carousel
				className="max-w-7xl mx-auto"
				showArrows
				showIndicators
				infiniteLoop
				showThumbs
				autoPlay
				stopOnHover
				swipeable
				dynamicHeight
				emulateTouch
				thumbWidth={null}
				interval={8000}
				children={items}
			/>
		</Section>
	);
}
