import { Library } from "./PackageCardComponents";

export default function PackageCard({ title, subtitle, description, color, children }) {
    return (
        <div className="grid grid-cols-2 gap-x-20 mb-20">
            <div>
                <h2 className="mb-3 col-span-full">
                    <div className="font-extrabold text-2xl text-primary-500 mb-1">{title}</div>
                    <div className="text-xl text-slate-400">{subtitle}</div>
                </h2>
                <div className="prose">
                    <p>{description}</p>
                </div>
            </div>
            <Library color={color}>
                {children}
            </Library>
        </div>
    );
}
