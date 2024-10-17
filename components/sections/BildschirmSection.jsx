import ButtonGroup from "@/components/common/ButtonGroup";
import Button from "@/components/common/Button";
import BaseSection from "@/components/sections/BaseSection";
import { Github, Globe2 } from "react-bootstrap-icons";

export default function BildschirmSection() {
    return (
        <BaseSection
            title="Bildschirm"
            subtitle="Opinionated JavaScript framework for building real-time dashboards"
            tags={["Open-Source", "Homelab"]}
            image={
                <div className="flex-1 overflow-visible pt-8">
                    <img
                        className="w-full lg:absolute max-w-4xl lg:px-8"
                        src="/images/bildschirm-screenshot.png"
						loading="lazy"
                    />
                </div>
            }
            color="violet"
        >
            <p className="mb-2 !text-primary-200">
                Well… every person with a homelab seems to write their own
                custom dashboard at some point. I know I needed one, so I did
                what any sane person would do and wrote my own framework.
            </p>
            <p className="mb-12 !text-primary-200">
                Bildschirm is meant for custom-built homelab dashboards for
                nerds like me. It uses a WebSocket-driven widget system to
                enable super fast interactions. Flipping the light switch feels
                instant. You can easily add your own interactive widgets and
                even embed other self-hosted apps. It already has a widget to
                show DB train departure times (and delays, which is arguably
                more important here in Germany).
            </p>
            <p className="mb-12 !text-primary-200"></p>

            <ButtonGroup>
                {/* <Button href="/projects/bildschirm" block internal>
                    Read more
                </Button> */}
				<Button
					href="https://bildschirm.dev"
					block
					newTab
					rightIcon={<Globe2 size={20} className="opacity-80" />}
				>
					Website
				</Button>
                <Button
                    href="https://github.com/capevace/bildschirm"
                    block
                    inverted
                    newTab
                    rightIcon={<Github size={20} className="opacity-80" />}
                >
                    GitHub
                </Button>
            </ButtonGroup>
        </BaseSection>
    );
}
