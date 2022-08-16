import ButtonGroup from '@/components/common/ButtonGroup';
import Button from '@/components/common/Button';
import BaseSection from '@/components/sections/BaseSection';
import { Github } from 'react-bootstrap-icons';

export default function ICloudPhotosSection() {
	return (
		<BaseSection
			title="iCloud Photos Backup"
			subtitle="Command-line tool to backup your iCloud Photos with a self-hosted web UI"
			tags={['Software', 'Self-Hosted']}
			image={
				<div className="flex-1 flex items-center justify-center overflow-visible">
					<img className="max-w-sm" src="/images/icloud-backup.png" />
				</div>
			}
			color="blue"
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
				<Button href="/projects/icloud-backup-suite" block internal>
					Read more
				</Button>
				<Button
					href="https://github.com/capevace/icloud-photos-backup"
					block
					inverted
					rightIcon={<Github size={20} className="opacity-80" />}
				>
					Visit GitHub Repo
				</Button>
			</ButtonGroup>
		</BaseSection>
	);
}
