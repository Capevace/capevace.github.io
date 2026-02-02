import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Github, Globe, Star, ExternalLink } from 'react-bootstrap-icons';
import Image from 'next/image';

// Generate a consistent color based on project name
function generateColor(name) {
  const colors = [
    'from-blue-400 to-blue-600',
    'from-teal-400 to-teal-600',
    'from-violet-400 to-violet-600',
    'from-rose-400 to-rose-600',
    'from-amber-400 to-amber-600',
    'from-emerald-400 to-emerald-600',
    'from-cyan-400 to-cyan-600',
    'from-fuchsia-400 to-fuchsia-600',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function ProjectCard({ project, index }) {
  const [imageError, setImageError] = useState(false);
  const colorClass = generateColor(project.name);
  
  // Determine if project has an image
  const hasImage = !imageError && project.imageUrl;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <div className="bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border)] overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300">
        {/* Image or Emoji Placeholder */}
        <div className="relative h-48 overflow-hidden">
          {hasImage ? (
            <>
              <Image
                src={project.imageUrl}
                alt={project.name}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                onError={() => setImageError(true)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </>
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${colorClass} flex items-center justify-center`}>
              <span className="text-6xl drop-shadow-lg">{project.emoji || '📦'}</span>
            </div>
          )}
          
          {/* Status Badge */}
          {project.date === 'now' && (
            <span className="absolute top-3 right-3 bg-teal-500 text-white text-xs font-semibold px-2 py-1 rounded-full">
              Active
            </span>
          )}
          {project.takenOffline === 'TRUE' && (
            <span className="absolute top-3 right-3 bg-slate-500 text-white text-xs font-semibold px-2 py-1 rounded-full">
              Archived
            </span>
          )}
        </div>
        
        {/* Content */}
        <div className="p-5">
          {/* Title */}
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2 line-clamp-1">
            {project.name}
          </h3>
          
          {/* Description */}
          <p className="text-sm text-[var(--color-text-secondary)] mb-4 line-clamp-2 leading-relaxed">
            {project.description || 'No description available'}
          </p>
          
          {/* Tech Tags */}
          {project.technology && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {project.technology.split(', ').slice(0, 3).map((tech, i) => (
                <span 
                  key={i}
                  className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
          
          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-3">
              {/* Stars */}
              {project.stars > 0 && (
                <span className="flex items-center gap-1 text-sm text-[var(--color-text-tertiary)]">
                  <Star className="w-4 h-4" />
                  {project.stars}
                </span>
              )}
              
              {/* Type Badge */}
              <span className="text-xs font-medium text-[var(--color-accent)]">
                {project.type}
              </span>
            </div>
            
            {/* Links */}
            <div className="flex items-center gap-2">
              {project.githubUrl && (
                <a 
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {(project.publicUrl || project.landingPage) && (
                <a 
                  href={project.publicUrl || project.landingPage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function MasonryGrid({ projects }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');

  const filteredProjects = useMemo(() => {
    let result = projects.filter(p => !p.hidden);
    
    // Search
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(searchLower) ||
        (p.description && p.description.toLowerCase().includes(searchLower)) ||
        (p.technology && p.technology.toLowerCase().includes(searchLower))
      );
    }
    
    // Filter
    if (filter !== 'all') {
      result = result.filter(p => {
        if (filter === 'featured') return p.featured;
        if (filter === 'apps') return p.type === 'App';
        if (filter === 'libraries') return p.type === 'Library';
        if (filter === 'tools') return p.type === 'Tool' || p.type === 'Self Hostable';
        if (filter === 'experiments') return p.type === 'Experiment';
        return true;
      });
    }
    
    // Sort
    result.sort((a, b) => {
      if (sortBy === 'date') {
        if (a.date === 'now' && b.date !== 'now') return -1;
        if (b.date === 'now' && a.date !== 'now') return 1;
        if (a.date && b.date) return new Date(b.date) - new Date(a.date);
        return 0;
      }
      if (sortBy === 'stars') {
        return (b.stars || 0) - (a.stars || 0);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });
    
    return result;
  }, [projects, search, filter, sortBy]);

  return (
    <div className="space-y-8">
      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all"
          />
        </div>
        
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-3 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          >
            <option value="all">All</option>
            <option value="featured">Featured</option>
            <option value="apps">Apps</option>
            <option value="libraries">Libraries</option>
            <option value="tools">Tools</option>
            <option value="experiments">Experiments</option>
          </select>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-3 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          >
            <option value="date">Newest</option>
            <option value="stars">Most Stars</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      {/* Masonry Grid */}
      <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
        <AnimatePresence mode="popLayout">
          {filteredProjects.map((project, index) => (
            <div key={project.name} className="break-inside-avoid">
              <ProjectCard project={project} index={index} />
            </div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredProjects.length === 0 && (
        <div className="text-center py-16">
          <span className="text-6xl mb-4 block">🔍</span>
          <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
            No projects found
          </h3>
          <p className="text-[var(--color-text-secondary)]">
            Try adjusting your search or filters
          </p>
        </div>
      )}
    </div>
  );
}
