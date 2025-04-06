import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { Mortarboard, Globe2 } from "react-bootstrap-icons";
import * as icons from "react-bootstrap-icons";

export default function DomosSection() {
	return (
		<BaseSection
			title={
				<img
					className=" h-20"
					src="/images/data-wizard-logo.svg"
					loading="lazy"
				/>
			}
			subtitle="Embed magical JSON extraction from PDFs, docs and images directly in your forms"
			// tags={["Open-Source", "Software", "Linked-Data"]}
			image={
				<div className="flex-1 overflow-visible pt-0">
					<img
						className="lg:absolute w-full max-w-4xl rounded-lg shadow-lg"
						src="/images/projects/data-wizard/screenshot.jpeg"
						loading="lazy"
					/>
				</div>
			}
			color="slate"
		>
			<p className="mb-2 text-base/7 text-slate-200">
				In the real world, we're constantly drowning in unstructured
				data - PDFs, images, and documents that contain valuable
				information but are a pain to process systematically. That's why
				I created Data Wizard, a tool to extract structured JSON data
				from these sources, regardless of their format, the file size,
				or the number of pages. It's like a magic wand for your
				unstructured data.
			</p>
			<p className="mb-2 text-base/7 text-slate-200">
				Data Wizard is designed to be easily embedded into existing
				software and workflows, regardless of tech stack. You can
				integrate it via an iFrame, make API calls, or directly use the
				powerful PHP AI SDK it is built with. The core concept is
				straightforward: you provide a JSON schema, and Data Wizard
				fully takes care of extracting the corresponding data from your
				documents using multiple strategies, depending on the kind of
				data you're working with.
			</p>
			<p className="mb-12 text-base/7 text-slate-200">
				You won't have to worry about context sizes, file chunking or
				getting yet another <code>```json</code> prefix in your LLM
				responses. It's setup to support any LLM provider and
				automatically generates UIs and validates data based on your
				schema. It's built for developers who want to ship features,
				instead of yelling at an LLM to{" "}
				<strong>please just return JSON 🙏🏻</strong> all the time.
			</p>

			<div className="flex flex-col gap-5">
				<Button
					href="https://docs.data-wizard.ai/quick-start"
					block
					newTab
					color="primary"
					rightIcon={<Globe2 size={20} className="opacity-80" />}
				>
					Try it for free using Docker
				</Button>
				<Button
					href="https://data-wizard.ai"
					block
					newTab
					rightIcon={<Globe2 size={20} className="opacity-80" />}
				>
					Visit Website
				</Button>
				<Button
					href="https://github.com/Capevace/bachelor-thesis-submission"
					block
					inverted
					newTab
					rightIcon={
						<icons.CardHeading size={20} className="opacity-80" />
					}
				>
					Read my thesis
				</Button>
				<Button
					href="https://docs.data-wizard.ai"
					block
					inverted
					newTab
					rightIcon={<Mortarboard size={20} className="opacity-80" />}
				>
					Read the documentation
				</Button>
			</div>
		</BaseSection>
	);
}
