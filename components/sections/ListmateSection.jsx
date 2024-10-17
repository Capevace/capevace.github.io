import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { Github } from "react-bootstrap-icons";

export default function ListmateSection() {
    return (
        <BaseSection
            title="Listmate"
            subtitle="Semantically manage personal collections of music, movies and more"
            // tags={["Open-Source", "Software", "Linked-Data"]}
            image={
                <div className="flex-1 overflow-visible pt-0">
                    <img
						loading="lazy"
                        className="lg:absolute w-full max-w-4xl"
                        src="/images/listmate-screenshot.png"
                    />
                </div>
            }
            color="slate"
        >
            <p className="mb-2 !text-primary-300">
                Listmate is a tool for managing lists of things. It works best
                with music and other media, but can technically be used for
                anything.
            </p>
            <p className="mb-2 !text-primary-300">
                It features a unique data model that unifies allows records to
                be linked together semantically. The song "Rock with You" by
                Michael Jackson, for example, has lots of songs that remix,
                sample, or cover it. This is especially useful for DJs and other
                people that curate their own music libraries.
            </p>
            <p className="mb-12 !text-primary-300">
                You can store music data without the actual songs, as outside
                sources like Spotify, Apple Music, and YouTube can also be
                linked to the records.
            </p>

            <ButtonGroup>
                {/* <Button href="/projects/listmate" block internal>
                    Read more
                </Button> */}
                <Button
                    href="https://github.com/capevace/listmate"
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
