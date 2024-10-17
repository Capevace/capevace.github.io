import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "./BaseSection";
import { BoxArrowUpRight } from "react-bootstrap-icons";

export default function SaufChatSection() {
    return (
        <BaseSection
            title="SAUF.chat"
            subtitle="Peer-to-peer group video calls and Spotify playback sync"
            tags={["Software", "WebRTC"]}
            image={
                <div className="flex-1 overflow-visible">
                    <img
                        className="lg:w-[700px] lg:absolute transition duration-2500 ease-out rounded-lg"
                        src="/images/saufchat-screenshot.png"
						loading="lazy"
                    />
                </div>
            }
            color="yellow"
        >
            <p className="mb-12 !text-primary-900">
                During the pandemic, group hangouts were a bit of a pain. With
                multiple people on all ends, listening to music together was a
                nightmare. So I built SAUF.chat, a peer-to-peer group video
                calling app with Spotify playback sync. It used a WebRTC-based
                synchronization engine, so everyone hears the same beat drop at
                the same time.
            </p>

            <ButtonGroup>
                <Button href="/projects/sauf-chat" block internal>
                    Read more
                </Button>
                <Button
                    block
                    inverted
                    newTab
                    rightIcon={<BoxArrowUpRight className="opacity-80" />}
                    disabled
                    className="cursor-not-allowed opacity-50"
                >
                    No longer available
                </Button>
            </ButtonGroup>
        </BaseSection>
    );
}
