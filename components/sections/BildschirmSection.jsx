import ButtonGroup from '@/components/common/ButtonGroup';
import Button from '@/components/common/Button';
import BaseSection from '@/components/sections/BaseSection';
import { Github } from 'react-bootstrap-icons';

export default function BildschirmSection() {
	return (
		<BaseSection
			title="Bildschirm"
			subtitle="Opinionated JavaScript framework for building real-time dashboards"
			tags={['Open-Source', 'Homelab']}
			image={
				<div className="flex-1 overflow-visible pt-8">
					<img
						className="w-full lg:absolute max-w-4xl lg:px-8"
						src="/images/bildschirm-screenshot.png"
					/>
				</div>
			}
			color="violet"
		>
			<p className="mb-12">
				Lorem ipsum dolor sit amet, consectetur adipisicing elit, sed do
				eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
				enim ad minim veniam, quis nostrud exercitation ullamco laboris
				nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor
				in reprehenderit in voluptate velit esse cillum dolore eu fugiat
				nulla pariatur. Excepteur sint occaecat cupidatat non proident,
				sunt in culpa qui officia deserunt mollit anim id est laborum.
			</p>

			<ButtonGroup>
				<Button href="/projects/bildschirm" block internal>
					Read more
				</Button>
				<Button
					href="https://github.com/capevace/bildschirm"
					block
					inverted
					newTab
					rightIcon={<Github size={20} className="opacity-80" />}
				>
					Visit GitHub Repo
				</Button>
			</ButtonGroup>
		</BaseSection>
	);
}
