import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { Github } from "react-bootstrap-icons";

export default function ImmocoreSection() {
    return (
        <BaseSection
            title="immocore"
            subtitle="Modern software to manage and market commercial real estate"
            // tags={["Open-Source", "Software", "Linked-Data"]}
            image={
                <div className="flex-1 overflow-visible pt-0">
                    <img
                        className="lg:absolute w-full max-w-4xl rounded-lg shadow-lg"
                        src="/images/projects/immocore/screenshot.png"
                        loading="lazy"
                    />
                </div>
            }
            color="blue"
        >
            <p className="mb-2 !text-primary-300">
                The digital status quo in the German commercial real estate
                market is a highly fragmented and inefficient landscape that to
                this day relies on manual paper-based processes and outdated
                technology.
            </p>
            <p className="mb-2 !text-primary-300">
                immocore, is a software solution that leverages modern tools and
                data sources to collect and analyze detailed information about
                commercial real estate properties. Our intricate and detailed
                data model is used to allow real estate professionals and their
                customers, as well as machine learning models and LLMs to get a
                comprehensive understanding of real estate properties.
            </p>
            <p className="mb-12 !text-primary-300">
                Agents and landlords can use immocore to manage their properties,
                using automated tools to generate marketing materials, manage
                tenant relationships, and analyze the performance of their
                properties.
            </p>

            <ButtonGroup>
                <Button href="https://immocore.com" block internal>
                    Read more
                </Button>
                <Button href="https://immocore.com" block inverted newTab>
                    Try it today
                </Button>
            </ButtonGroup>
        </BaseSection>
    );
}
