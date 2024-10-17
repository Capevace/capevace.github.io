import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { Github } from "react-bootstrap-icons";

export default function DomosSection() {
    return (
        <BaseSection
            title="domos"
            subtitle="Modern software to manage and market commercial real estate"
            // tags={["Open-Source", "Software", "Linked-Data"]}
            image={
                <div className="flex-1 overflow-visible pt-0">
                    <img
                        className="lg:absolute w-full max-w-4xl rounded-lg shadow-lg"
                        src="/images/projects/domos/screenshot.png"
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
                domos, is a software solution that leverages modern tools and
                data sources to collect and analyze detailed information about
                commercial real estate properties. Our intricate and detailed
                data model is used to allow real estate professionals and their
                customers, as well as machine learning models and LLMs to get a
                comprehensive understanding of real estate properties.
            </p>
            <p className="mb-12 !text-primary-300">
                Agents and landlords can use domos to manage their properties,
                using automated tools to generate marketing materials, manage
                tenant relationships, and analyze the performance of their
                properties.
            </p>

            <ButtonGroup>
                <Button href="https://domos.de" block internal>
                    Read more
                </Button>
                <Button href="https://domos.de" block inverted newTab>
                    Try it today
                </Button>
            </ButtonGroup>
        </BaseSection>
    );
}
