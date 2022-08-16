import Button from '@/components/common/Button';
import ButtonGroup from '@/components/common/ButtonGroup';
import BaseSection from '@/components/sections/BaseSection';
import { Github } from 'react-bootstrap-icons';

export default function ListmateSection() {
	return (
		<BaseSection
			title="Listmate"
			subtitle="Opinionated JavaScript framework for building real-time dashboards"
			tags={['Open-Source', 'Software', 'Linked-Data']}
			image={
				<div className="flex-1 overflow-visible pt-0">
					<img
						className="lg:absolute w-full max-w-4xl"
						src="/images/listmate-screenshot.png"
					/>
				</div>
			}
			color="slate"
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
				<Button href="/projects/sauf-chat" block internal>
					Read more
				</Button>
				<Button
					href="https://sauf.chat"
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
