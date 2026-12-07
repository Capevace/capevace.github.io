// Dev-only art lab: http://localhost:5300/art-lab.html?p=<project name or slug>
// Shows one project's art at the sizes it's displayed at on /projects, inside
// a mock Retro OS window. Hover the window to make the art active.
import React from "react";
import { createRoot } from "react-dom/client";
import { projectsData } from "../../../data/projects";
import { slugOf } from "../shared";
import { ProjectArt } from ".";
import "../os.css";
import "../../../assets/style.css";

const params = new URLSearchParams(location.search);
const q = params.get("p") ?? "";
// Export mode (?export=<slug>&aspect=2&active=1): only the art, at its real
// CSS size (384px wide) zoomed 2x for a crisp recording. Used by
// scripts/export-art.sh to produce WEBM / GIF / PNG files.
const exportSlug = params.get("export");
const featured = projectsData.filter((p) => p.featured).sort((a, b) => a.featured! - b.featured!);
const shown = q ? featured.filter((p) => p.name === q || slugOf(p) === q) : featured;

const Frame: React.FC<{ title: string; width: number; children: React.ReactNode }> = ({ title, width, children }) => (
  <div className="os-window" style={{ width }} tabIndex={0}>
    <div className="os-titlebar flex items-center px-2 h-[22px] text-[12px] font-bold text-white bg-gradient-to-r from-[#5b2a86] to-[#d4418e]">
      {title}
    </div>
    <div className="p-[9px]">
      <div className="os-sunken bg-[#1e1433] p-[2px]">{children}</div>
    </div>
  </div>
);

if (exportSlug) {
  const p = featured.find((f) => f.name === exportSlug || slugOf(f) === exportSlug);
  const aspect = Number(params.get("aspect") ?? 2);
  const active = params.get("active") !== "0";
  document.body.style.margin = "0";
  // Never let Vite's error overlay (from unrelated in-progress files) end up in a recording
  const hide = document.createElement("style");
  hide.textContent = "vite-error-overlay{display:none!important}";
  document.head.append(hide);
  document.body.style.background = "#000";
  createRoot(document.getElementById("root")!).render(
    p ? (
      <div style={{ width: 384, zoom: 2 }} data-export-ready>
        <ProjectArt project={p} aspect={aspect} forceActive={active} className="block w-full h-auto" />
      </div>
    ) : (
      <p style={{ color: "white" }}>unknown project {exportSlug}</p>
    ),
  );
} else createRoot(document.getElementById("root")!).render(
  <div className="min-h-screen p-8 font-mono" style={{ background: "linear-gradient(#2c62c2,#97c0f0)" }}>
    {shown.map((p) => (
      <section key={p.name} className="mb-10">
        <h2 className="text-white font-bold mb-3">
          {p.name} <span className="opacity-60 font-normal">({slugOf(p)})</span>
        </h2>
        <div className="flex flex-wrap items-start gap-6">
          <Frame title={`${p.name}: window, desktop (384px)`} width={402}>
            <ProjectArt project={p} aspect={2} title className="block w-full aspect-[2/1] h-auto" />
          </Frame>
          <Frame title="phone (342px)" width={360}>
            <ProjectArt project={p} aspect={2} title className="block w-full aspect-[2/1] h-auto" />
          </Frame>
          <Frame title="explorer details (240px, 16:9)" width={258}>
            <ProjectArt project={p} aspect={16 / 9} className="block w-full aspect-[16/9] h-auto" />
          </Frame>
        </div>
      </section>
    ))}
  </div>,
);
