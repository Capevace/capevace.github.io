import Section from "@/components/Section";

export default function BaseSection({
    color,
    className,
    title,
    subtitle,
    tags = [],
    image,
    children,
}) {
    const Image =
        typeof image === "string" ? (
            <div className="flex-1 overflow-visible pt-0">
                <img className="lg:absolute lg:w-full" src={image} loading="lazy"/>
            </div>
        ) : (
            image
        );

    return (
        <Section
            color={color}
            className={`${className}  px-5 md:px-14 pt-32 pb-52 -mt-24 relative clip-wave`}
        >
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row w-full relative gap-16 justify-around">
                <div className="lg:w-2/5 text-lg">
                    <h1 className="font-semibold text-3xl mb-2 flex items-center justify-between gap-4 relative">
                        {title}
                    </h1>

                    {subtitle && (
                        <h2
                            className={`font-semibold text-2xl mb-8 text-section-alt`}
                        >
                            {subtitle}
                        </h2>
                    )}

                    {/* {tags.length > 0 && (
                        <tags className="flex items-center gap-2 mb-10 font-semibold opacity-80">
                            {tags.map((tag) => (
                                <a
                                    key={tag}
                                    href={`/tags/${tag.toLowerCase()}`}
                                    className={`tag tag-${color} tag-subtle`}
                                >
                                    {tag}
                                </a>
                            ))}
                        </tags>
                    )} */}

                    {children}
                </div>

                {Image}
            </div>
        </Section>
    );
}
