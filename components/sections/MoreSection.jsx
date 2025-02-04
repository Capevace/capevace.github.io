import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { ArrowRight, Youtube } from "react-bootstrap-icons";
import Section from "../Section";

export default function BeerbotSection() {
    return (
        <Section
            color="teal"
            className={`relative px-14 pt-32 pb-52 -mt-20 clip-wave`}
        >
			<div className="py-10 absolute inset-0 w-full flex flex-col items-center justify-center">
				<p className="text-2xl font-semibold mb-2">But wait, theres more...</p>
				<p className="text-lg max-w-md text-center font-medium mb-10">Head over to the projects page to see all of the things I've published over the years!</p>

				<Button 
					className="flex items-center gap-2" 
					internal 
					href="/projects"
				>
					<span>See all my projects</span>
					<ArrowRight className={"w-5"}/>
				</Button>
			</div>
		</Section>
    );
}
