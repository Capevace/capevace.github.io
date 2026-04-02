import React from "react";
import { motion } from "framer-motion";

export interface Project {
  id: string;
  title: string;
  description: string;
  link: string;
  logo?: string;
  screenshot?: string;
}

interface ProjectCardProps {
  project: Project;
  x: number;
  y: number;
  scale: number;
  index: number;
  isExiting: boolean;
  isReturning: boolean;
  skipAnimations: boolean;
  totalProjects: number;
  delay: number;
  returnDelay: number;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  x,
  y,
  scale,
  index,
  isExiting,
  isReturning,
  skipAnimations,
  totalProjects,
  delay,
  returnDelay,
}) => {
  // Calculate exit delay with ease-in curve
  const normalizedIndex = index / (totalProjects - 1);
  const easeInDelay = Math.pow(normalizedIndex, 3) * 0.5;

  const entranceDelay = skipAnimations ? 0 : (isReturning ? returnDelay : delay);

  // Card dimensions in pixels (at scale 1.0)
  const baseWidth = 340;
  const baseHeight = project.screenshot ? 280 : 120;

  return (
    <motion.a
      href={project.link}
      target="_blank"
      rel="noopener noreferrer"
      className="absolute pointer-events-auto block"
      style={{
        zIndex: totalProjects - index,
        width: baseWidth * scale,
      }}
      initial={{
        x: x,
        y: y + 50,
        scale: scale,
        opacity: 0,
      }}
      animate={skipAnimations ? {
        x: x,
        y: y + 50,
        scale: scale,
        opacity: 0,
      } : isExiting ? {
        x: x,
        y: y + 100,
        scale: scale,
        opacity: 0,
      } : {
        x: x,
        y: y,
        scale: scale,
        opacity: 1,
      }}
      transition={{
        type: (skipAnimations || isExiting) ? "tween" : "spring",
        stiffness: (skipAnimations || isExiting) ? undefined : 400,
        damping: (skipAnimations || isExiting) ? undefined : 25,
        delay: skipAnimations ? 0 : (isExiting ? easeInDelay : entranceDelay),
        duration: (skipAnimations || isExiting) ? 0 : undefined,
        ease: (skipAnimations || isExiting) ? "easeIn" : undefined,
      }}
      whileHover={
        !isExiting && !skipAnimations
          ? { 
              scale: scale * 1.05,
              y: y - 10,
              transition: { type: "spring", stiffness: 400, damping: 25 }
            }
          : undefined
      }
    >
      <div 
        className="relative overflow-hidden"
        style={{
          width: "100%",
          height: baseHeight * scale,
          background: "linear-gradient(135deg, rgba(30, 20, 51, 0.95) 0%, rgba(40, 25, 65, 0.95) 100%)",
          border: "2px solid #ff7ae0",
          borderRadius: "4px",
          boxShadow: "0 0 20px rgba(255, 122, 224, 0.3), 0 4px 20px rgba(0, 0, 0, 0.5)",
        }}
      >
        {/* Screenshot */}
        {project.screenshot && (
          <div 
            className="w-full overflow-hidden"
            style={{ 
              height: (baseHeight - 100) * scale,
              borderBottom: `1px solid rgba(255, 122, 224, 0.3)`
            }}
          >
            <img
              src={project.screenshot}
              alt={`${project.title} screenshot`}
              className="w-full h-full object-cover"
              style={{
                filter: "brightness(0.9) contrast(1.1)",
              }}
            />
          </div>
        )}

        {/* Content area with logo and text */}
        <div 
          className="flex items-start gap-3 p-3"
          style={{
            height: project.screenshot ? 100 * scale : baseHeight * scale,
          }}
        >
          {/* Logo */}
          {project.logo && (
            <div 
              className="shrink-0 overflow-hidden"
              style={{
                width: 40 * scale,
                height: 40 * scale,
                borderRadius: "4px",
                border: "1px solid rgba(255, 122, 224, 0.5)",
                background: "rgba(0, 0, 0, 0.3)",
              }}
            >
              <img
                src={project.logo}
                alt={`${project.title} logo`}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Title and Description */}
          <div className="flex flex-col min-w-0 flex-1">
            <h3 
              className="font-mono font-semibold text-white truncate"
              style={{
                fontSize: `${14 * scale}px`,
                lineHeight: 1.2,
                marginBottom: `${4 * scale}px`,
                textShadow: "0 0 10px rgba(255, 122, 224, 0.5)",
              }}
            >
              {project.title}
            </h3>
            <p 
              className="font-mono text-white/70 line-clamp-2"
              style={{
                fontSize: `${11 * scale}px`,
                lineHeight: 1.4,
              }}
            >
              {project.description}
            </p>
          </div>
        </div>

        {/* Corner accents */}
        <div 
          className="absolute top-0 left-0 w-3 h-3"
          style={{
            borderTop: `2px solid #ff7ae0`,
            borderLeft: `2px solid #ff7ae0`,
            borderTopLeftRadius: "2px",
          }}
        />
        <div 
          className="absolute top-0 right-0 w-3 h-3"
          style={{
            borderTop: `2px solid #ff7ae0`,
            borderRight: `2px solid #ff7ae0`,
            borderTopRightRadius: "2px",
          }}
        />
        <div 
          className="absolute bottom-0 left-0 w-3 h-3"
          style={{
            borderBottom: `2px solid #ff7ae0`,
            borderLeft: `2px solid #ff7ae0`,
            borderBottomLeftRadius: "2px",
          }}
        />
        <div 
          className="absolute bottom-0 right-0 w-3 h-3"
          style={{
            borderBottom: `2px solid #ff7ae0`,
            borderRight: `2px solid #ff7ae0`,
            borderBottomRightRadius: "2px",
          }}
        />

        {/* Hover glow effect */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          style={{
            background: "linear-gradient(135deg, rgba(255, 122, 224, 0.1) 0%, transparent 50%)",
          }}
        />
      </div>
    </motion.a>
  );
};
