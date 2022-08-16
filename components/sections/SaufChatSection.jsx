import Button from '@/components/common/Button';
import ButtonGroup from '@/components/common/ButtonGroup';
import BaseSection from './BaseSection';
import { BoxArrowUpRight } from 'react-bootstrap-icons';

export default function SaufChatSection() {
	return (
		<BaseSection
			title="SAUF.chat"
			subtitle="Peer-to-peer group video calls and Spotify playback sync"
			tags={['Software', 'WebRTC']}
			image={
				<div className="flex-1 overflow-visible">
					<img
						className="absolute transition duration-2500 ease-out rounded-lg"
						style={{ width: '700px' }}
						src="/images/saufchat-screenshot.png"
					/>
				</div>
			}
			color="yellow"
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
				<Button href="/projects/sauf-chat" block internal>
					Read more
				</Button>
				<Button
					href="https://sauf.chat"
					block
					inverted
					newTab
					rightIcon={<BoxArrowUpRight className="opacity-80" />}
				>
					Open SAUF.chat
				</Button>
			</ButtonGroup>
		</BaseSection>
	);
}
