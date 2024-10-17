import PageLayout from '@/components/layouts/PageLayout';
import Head from '@/components/layouts/Head';
import Tag from '@/components/common/Tag';
import ListmateSection from '@/components/sections/ListmateSection';
import Input from '@/components/common/Input';

import Image from 'next/image';
import Link from 'next/link';
import { formatDate } from '@/lib/dates';
import BlankSection from '@/components/sections/BlankSection';
import projects from '../../repos';

import alpacaIcon from '../../public/images/projects/alpaca/icon.png';
import bildschirmIcon from '../../public/images/projects/bildschirm/icon.png';
import clippoIcon from '../../public/images/projects/clippo/icon.png';
import convertGuruIcon from '../../public/images/projects/convert-guru/icon.png';
import hotspotBypassIcon from '../../public/images/projects/hotspot-bypass/icon.png';
import shippingTrackerIcon from '../../public/images/projects/wc-shipping-tracker/icon.png';
import { useMemo, useState } from 'react';
import Timeline from '../../components/Timeline';

const ICONS = [
	alpacaIcon,
	bildschirmIcon,
	clippoIcon,
	convertGuruIcon,
	hotspotBypassIcon,
	shippingTrackerIcon
];

export default function ProjectsIndex({ projects }) {
	const pageMeta = {
		title: 'Projects',
		subtitle: "Things I've made",
		color: 'violet'
	};

	return (
		<PageLayout meta={pageMeta}>
			<Head title={'Projects'} />

			<BlankSection contentClassName="max-w-4xl mx-auto">
				<Timeline projects={projects} />
			</BlankSection>
		</PageLayout>
	);
}

export async function getStaticProps({ params }) {

	return {
		props: {
			projects
		}
	};
}
