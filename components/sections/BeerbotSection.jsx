import Button from '@/components/common/Button';
import ButtonGroup from '@/components/common/ButtonGroup';
import BaseSection from '@/components/sections/BaseSection';
import { Youtube } from 'react-bootstrap-icons';

export default function BeerbotSection() {
	return (
		<BaseSection
			title="Beerbot 9000"
			subtitle="Autonomous beer-opening robot"
			tags={['Robotics', 'UR5e']}
			image={
				<div className="flex-1 overflow-visible pt-8 flex justify-center">
					<img
						className="lg:absolute lg:w-full lg:-mt-52 ml-20 lg:ml-96 opacity-75"
						// style={{ width: '1000px' }}
						src="/images/beerbot-2.png"
					/>
				</div>
			}
			color="red"
		>
			<p className="mb-12">
				Lorem ipsum dolor sit amet, consectetur adipisicing elit, sed do
				eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
				enim ad minim veniam, quis nostrud exercitation ullamco laboris
				nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor
				in reprehenderit in voluptate velit esse cillum dolore eu fugiat
				nulla pariatur. The only thing left for us humans to do, was
				actually enjoy the beer!
			</p>

			<ButtonGroup>
				<Button href="/projects/beerbot" block internal>
					Read more
				</Button>
				<Button
					href="https://user-images.githubusercontent.com/10093858/174289787-b21d34db-8c48-42bc-b72f-4ad1240fdec6.mp4"
					block
					inverted
					rightIcon={<Youtube size={25} className="opacity-80" />}
				>
					Watch the video
				</Button>
			</ButtonGroup>
		</BaseSection>
	);
}
