import React, { useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface Project {
  name: string;
  githubUrl?: string | null;
  publicUrl?: string | null;
  date: string;
  technology?: string | null;
  description?: string | null;
  type?: string | null;
  stars?: number | null;
}

interface ProjectsContentProps {
  isVisible: boolean;
  onClose: () => void;
  projects: Project[];
}

export const ProjectsContent: React.FC<ProjectsContentProps> = ({
  isVisible,
  onClose,
  projects,
}) => {
  const wasVisibleOnMountRef = useRef(isVisible);
  const isDirectVisit = wasVisibleOnMountRef.current;

  // Filter and group projects by year
  const groupedProjects = useMemo(() => {
    // Filter visible projects with descriptions
    const visibleProjects = projects.filter(
      (p) =>
        p.name &&
        p.description &&
        p.date !== "now" &&
        p.date !== null
    );

    // Extract year from date (format: YYYY-MM)
    const getYear = (date: string) => {
      if (date === "now") return new Date().getFullYear();
      return parseInt(date.split("-")[0], 10);
    };

    // Group by year
    const grouped = visibleProjects.reduce((acc, project) => {
      const year = getYear(project.date);
      if (!acc[year]) acc[year] = [];
      acc[year].push(project);
      return acc;
    }, {} as Record<number, Project[]>);

    // Sort years descending
    const sortedYears = Object.keys(grouped)
      .map(Number)
      .sort((a, b) => b - a);

    // Sort projects within each year by date (newest first)
    sortedYears.forEach((year) => {
      grouped[year].sort((a, b) => {
        if (a.date === "now") return -1;
        if (b.date === "now") return 1;
        return b.date.localeCompare(a.date);
      });
    });

    return { grouped, years: sortedYears };
  }, [projects]);

  const containerDelay = isDirectVisit ? 0 : 0.5;
  const contentDelay = isDirectVisit ? 0.1 : 0.7;
  const listBaseDelay = isDirectVisit ? 0.2 : 0.8;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: { duration: 0.8, delay: containerDelay },
          }}
          exit={{ opacity: 0, transition: { duration: 0.3, delay: 0 } }}
          className="fixed inset-0 z-20 overflow-y-auto pointer-events-none"
        >
          <div className="min-h-full flex flex-col items-center pt-52 sm:pt-52 md:pt-64 pb-16">
            <div className="w-full max-w-2xl mx-auto px-8 pointer-events-auto">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.8, delay: contentDelay },
                }}
                exit={{
                  opacity: 0,
                  y: 30,
                  transition: { duration: 0.3, delay: 0 },
                }}
                className="space-y-8"
              >
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  onClick={onClose}
                  className="font-mono text-black pointer-events-auto"
                >
                  ← back
                </motion.button>

                <div className="space-y-8">
                  {groupedProjects.years.map((year, yearIndex) => (
                    <motion.div
                      key={year}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: 0.6,
                          delay: listBaseDelay + yearIndex * 0.1,
                        },
                      }}
                      exit={{
                        opacity: 0,
                        y: 20,
                        transition: { duration: 0.3, delay: 0 },
                      }}
                      className="space-y-3"
                    >
                      <p
                        className="font-mono text-xs tracking-wider uppercase"
                        style={{ opacity: 0.4, color: "black" }}
                      >
                        {year}
                      </p>
                      <div className="space-y-1">
                        {groupedProjects.grouped[year].map(
                          (project, projectIndex) => (
                            <motion.a
                              key={project.name}
                              href={
                                project.publicUrl ||
                                project.githubUrl ||
                                undefined
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              initial={{ opacity: 0, x: -10 }}
                              animate={{
                                opacity: 1,
                                x: 0,
                                transition: {
                                  duration: 0.4,
                                  delay:
                                    listBaseDelay +
                                    yearIndex * 0.1 +
                                    projectIndex * 0.05,
                                },
                              }}
                              exit={{
                                opacity: 0,
                                x: -10,
                                transition: { duration: 0.2, delay: 0 },
                              }}
                              className="group block py-1.5 px-2 -mx-2 rounded transition-colors hover:bg-black/5"
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 min-w-0">
                                  <h3
                                    className="font-mono text-sm font-medium truncate group-hover:underline"
                                    style={{ opacity: 0.6, color: "black" }}
                                  >
                                    {project.name}
                                  </h3>
                                  {project.type && (
                                    <span
                                      className="font-mono text-xs hidden sm:block"
                                      style={{ opacity: 0.3, color: "black" }}
                                    >
                                      {project.type}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  {project.technology && (
                                    <span
                                      className="font-mono text-xs hidden md:block"
                                      style={{ opacity: 0.3, color: "black" }}
                                    >
                                      {project.technology.split(",")[0]}
                                    </span>
                                  )}
                                  {project.stars !== null &&
                                    project.stars !== undefined &&
                                    project.stars > 0 && (
                                      <span
                                        className="font-mono text-xs flex items-center gap-1"
                                        style={{ opacity: 0.3, color: "black" }}
                                      >
                                        <svg
                                          width="12"
                                          height="12"
                                          viewBox="0 0 24 24"
                                          fill="currentColor"
                                          style={{ opacity: 0.5 }}
                                        >
                                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                        </svg>
                                        {project.stars}
                                      </span>
                                    )}
                                </div>
                              </div>
                            </motion.a>
                          )
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
