import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { Github, Mortarboard, Globe2 } from "react-bootstrap-icons";
import { Code } from "@/components/PackageCardComponents";

import * as icons from "react-bootstrap-icons";

export default function LlmMagicSection() {
	return (
		<BaseSection
			title="LLM Magic"
			subtitle="An model-agnostic Laravel SDK for LLM inference"
			// tags={["Open-Source", "Software", "Linked-Data"]}
			image={
				<div className="flex-1 overflow-visible pt-0">
					<Code
						className="mb-5 !bg-rose-100/90 !text-white"
						fontSize=".8rem"
					>
						{`
$answer = Magic::chat()
	->prompt('What is the capital of France?')
	->text();

// -> Paris



$data = Magic::extract()
	->model('anthropic/claude-3.7-sonnet')
	->strategy(ParallelStrategy::class)
	->schema([
		'type' => 'object',
		'properties' => [
			'amount' => ['type' => 'float'],
			'invoice_number' => ['type' => 'string'],
		],
	])
	->artifacts([
		DiskArtifact::disk('s3', 'path/to/huge-file.pdf'),
	])
	->send();

// -> ['amount' => 123.45, 'invoice_number' => 'INV-123']



$answer = Magic::chat()
	->model(Gemini::flash_2_lite())
	->tools([
		'add' => fn (int $a, int $b) => $a + $b,
		'subtract' => fn (int $a, int $b) => $a - $b,
		'multiply' => fn (int $a, int $b) => $a * $b,
		'divide' => fn (int $a, int $b) => $a / $b,
	])
	->prompt('What is 2 + 2 - (3 * 4)?')
	->lastText();

// -> I've calculated the answer to be -8.`.trim()}
					</Code>
				</div>
			}
			color="rose"
		>
			<p className="mb-2 text-base/7 text-slate-200">
				Everyone implements the OpenAI API... well, unless they don't.
			</p>
			<p className="mb-2 text-base/7 text-slate-200">
				When I started building Data Wizard and working with LLMs in
				PHP, I realized there was no good generic SDK to use yet. The
				OpenAI library is fine and can be adapted for other providers
				that implement the same interface, but it doesn't support all
				the features of other providers. Also, things like tool calling,
				streaming and other things had to be implemented manually, with
				is repetitive and error-prone.
			</p>
			<p className="mb-2 text-base/7 text-slate-200">
				LLM Magic abstracts away the underlying API and provides a
				unified interface for all providers. On top of that, it makes
				tool calling and deep integration into your UI and into Laravel
				itself super easy, by using reflection and other PHP/Laravel
				features to automatically generate the necessary code to call
				your tools.
			</p>

			<p className="mb-2 text-base/7 text-slate-200">
				This is a massive improvement to the developer experience and
				helps you ship features faster. It also makes it easier super
				simple to swap out the LLM provider with a single line, and can
				even be done dynamically.
			</p>

			<p className="mb-12 text-base/7 text-slate-200 font-semibold">
				LLM Magic is what powers Data Wizard under the hood, but is
				available as a standalone package. I'm still working on the
				documentation, but you can refer to my thesis for more
				information on how it works and how to use it.
			</p>

			<div className="flex flex-col gap-5">
				<Button
					href="https://github.com/capevace/llm-magic"
					block
					inverted
					newTab
					rightIcon={<Github size={20} className="opacity-80" />}
				>
					GitHub
				</Button>
				<Button
					href="https://github.com/capevace/bachelor-thesis-submission"
					block
					inverted
					newTab
					rightIcon={<Mortarboard size={20} className="opacity-80" />}
				>
					Read the thesis
				</Button>
			</div>
		</BaseSection>
	);
}
