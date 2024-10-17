import ButtonGroup from "@/components/common/ButtonGroup";
import Button from "@/components/common/Button";
import BaseSection from "@/components/sections/BaseSection";
import { Github } from "react-bootstrap-icons";

export default function ICloudPhotosSection() {
    return (
        <BaseSection
            title="iCloud Photos Backup"
            subtitle="Command-line tool to backup your iCloud Photos with a self-hosted web UI"
            tags={["Software", "Self-Hosted"]}
            image={
                <div className="flex-1 flex items-center justify-center overflow-visible">
                    <img className="max-w-sm" src="/images/icloud-backup.png" loading="lazy"/>
                </div>
            }
            color="blue"
        >
            <p className="mb-12 !text-primary-200">
                iCloud Photos Backup allows you to save your iCloud Photos to a
                local folder and generate a web interface to browse them. It
                works using the local iCloud Photos library directly, so no
                downloads are necessary. The web interface is output as a static
                site, so you can host it anywhere.
            </p>

            <ButtonGroup>
                {/* <Button href="/projects/icloud-backup-suite" block internal>
                    Read more
                </Button> */}
                <Button
                    href="https://github.com/capevace/icloud-photos-backup"
                    block
                    inverted
                    rightIcon={<Github size={20} className="opacity-80" />}
                >
                    Visit GitHub Repo
                </Button>
            </ButtonGroup>
        </BaseSection>
    );
}
