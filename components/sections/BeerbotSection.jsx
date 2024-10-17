import Button from "@/components/common/Button";
import ButtonGroup from "@/components/common/ButtonGroup";
import BaseSection from "@/components/sections/BaseSection";
import { Youtube } from "react-bootstrap-icons";

export default function BeerbotSection() {
    return (
        <BaseSection
            title="Beerbot 9000"
            subtitle="Autonomous beer-opening robot"
            tags={["Robotics", "UR5e"]}
            image={
                <div className="flex-1 overflow-visible pt-8 flex justify-center">
                    <img
                        className="lg:absolute lg:w-full lg:-mt-52 ml-20 lg:ml-96 opacity-75"
                        // style={{ width: '1000px' }}
                        src="/images/beerbot-2.png"
						loading="lazy"
                    />
                </div>
            }
            color="red"
        >
            <p className="mb-2 !text-primary-100">
                During my time at Leuphana University, I got the opportunity to play around with a
                UR5e robot arm. Naturally, my German instincts kicked in and I
                built a robot that autonomously opens beer bottles.
            </p>
            <p className="mb-12 !text-primary-100">
                Beerbot9000 is a fully automatic robot arm that grabs a beer
                bottle, opens it, and then serves it to you. The robot is
                controlled from an external web interface and used computer
                vision to discover the location of the bottle (until it didn't and we ran out of time to fix it).
            </p>

            <ButtonGroup>
                <Button href="/presentations/2022-beerbot.pdf" block internal>
                    Read more
                </Button>
                <Button
                    href="https://user-images.githubusercontent.com/10093858/174289787-b21d34db-8c48-42bc-b72f-4ad1240fdec6.mp4"
                    block
                    inverted
                    rightIcon={<Youtube size={25} className="opacity-80" />}
                >
                    Watch the video
                </Button>
            </ButtonGroup>
        </BaseSection>
    );
}
