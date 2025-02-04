import { GetStartedButton, GitHubButton, Library } from "./PackageCardComponents";
import craneSrc from "@/public/images/crane.png";

export default function PackageCard({ title, aside = null, packageName = null, subtitle, description = null, color, raw, children }) {
    return (
        <div className="grid lg:grid-cols-2 items-start gap-y-20 gap-x-20 mb-32">
            <div className={'w-full pr-5'}>
                <h2 className="mb-10 col-span-full">
                    <div className="font-extrabold text-2xl text-primary-500 mb-2 flex items-center flex-wrap justify-between gap-y-2">
						<span>{title}</span>
						{packageName && (
							<span className="font-normal font-mono text-[0.6rem] leading-none bg-primary-100 text-primary-950 rounded px-1.5 py-1">{packageName}</span>
						)}
					</div>
                    <div className="text-xl text-slate-400">{subtitle}</div>
                </h2>
                <div className="prose">
                    <p>{description}</p>
					
					{raw}
                </div>
            </div>
			
			<div className="group">
				{aside}
				<Library color={color}>	
					{children}
				</Library>
			</div>
        </div>
    );
}

export function UnderConstruction() {
	return (
		<div className="pointer-events-none relative z-10 top-0 w-full group-hover:-skew-y-2 transform transition-transform duration-1000 origin-right	">
			<img 
				className="absolute top-0 right-0 -mt-[6.3rem] -mr-8 w-64  "
				src={craneSrc.src}
			/>
			<span className="min-w-max absolute transform -rotate-[4deg] top-0 right-0 mr-[3.5rem] group-hover:translate-y-20 -mt-[1rem] bg-yellow-300/70 shadow-sm text-yellow-700 font-semibold px-2 py-1 text-xs group-hover:-skew-y-2 transition-transform duration-[5s]">
				WARNING: UNDER CONSTRUCTION
			</span>
		</div>
	);
}