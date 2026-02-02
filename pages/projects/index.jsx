import { useState, useMemo } from 'react';
import { Github, ExternalLink, Star, Search, Filter, Code2, Package, Wrench, FlaskConical, Sparkles } from 'lucide-react';
import Head from '@/components/layouts/Head';
import PageLayout from '@/components/layouts/PageLayout';

// Generate a consistent color based on project name
function generateColor(name) {
  const colors = [
    'from-blue-400/80 to-blue-600/80',
    'from-teal-400/80 to-teal-600/80',
    'from-violet-400/80 to-violet-600/80',
    'from-rose-400/80 to-rose-600/80',
    'from-amber-400/80 to-amber-600/80',
    'from-emerald-400/80 to-emerald-600/80',
    'from-cyan-400/80 to-cyan-600/80',
    'from-fuchsia-400/80 to-fuchsia-600/80',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

// Generate a consistent emoji based on project name
function generateEmoji(name) {
  const emojis = [
    '🚀', '⚡', '🔥', '💡', '🎯', '🎨', '🔧', '📦', '🎪', '🎭',
    '🎸', '🎹', '🎲', '🎰', '🎳', '🎯', '🎱', '🎮', '🎨', '🎬',
    '📱', '💻', '🔌', '🔋', '📡', '🔭', '🔬', '📊', '📈', '📉',
    '🔐', '🔑', '🗝️', '📬', '📭', '📮', '🗳️', '✉️', '📨', '📩',
    '📤', '📥', '📦', '📫', '📪', '📬', '📭', '📮', '🗳️', '✏️',
    '✒️', '🖋️', '🖊️', '🖌️', '🖍️', '📝', '💼', '📁', '📂', '🗂️',
    '📅', '📆', '🗒️', '🗓️', '📇', '📈', '📉', '📊', '📋', '📌',
    '📍', '📎', '🖇️', '📏', '📐', '✂️', '🗃️', '🗄️', '🗑️', '🔒',
    '🔓', '🔏', '🔐', '🔑', '🗝️', '🔨', '🪓', '⛏️', '⚒️', '🛠️',
    '🗡️', '⚔️', '💣', '🏹', '🛡️', '🔮', '📿', '💎', '🔩', '🔧',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return emojis[Math.abs(hash) % emojis.length];
}

function ProjectCard({ project, index }) {
  const colorClass = generateColor(project.name);
  const emoji = generateEmoji(project.name);
  const [isHovered, setIsHovered] = useState(false);
  
  // Map project types to icons
  const typeIcons = {
    'App': Sparkles,
    'Library': Package,
    'Tool': Wrench,
    'Self Hostable': Code2,
    'Experiment': FlaskConical,
  };
  const TypeIcon = typeIcons[project.type] || Package;
  
  return (
    <div
      className="group break-inside-avoid mb-6"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      }}
    >
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
        {/* Image or Emoji Placeholder */}
        <div className="relative h-48 overflow-hidden">
          <div className={`w-full h-full bg-gradient-to-br ${colorClass} flex items-center justify-center`}>
            <span className="text-7xl drop-shadow-lg transform group-hover:scale-110 transition-transform duration-300">
              {emoji}
            </span>
          </div>
          
          {/* Status Badge */}
          {project.date === 'now' && (
            <span className="absolute top-3 right-3 bg-teal-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow-lg">
              Active
            </span>
          )}
          {project.takenOffline === 'TRUE' && (
            <span className="absolute top-3 right-3 bg-slate-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow-lg">
              Archived
            </span>
          )}
          
          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
        </div>
        
        {/* Content */}
        <div className="p-5">
          {/* Title Row */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
              {project.name}
            </h3>
            <TypeIcon className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0 mt-1" />
          </div>
          
          {/* Description */}
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 line-clamp-2 leading-relaxed">
            {project.description || 'No description available'}
          </p>
          
          {/* Tech Tags */}
          {project.technology && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {project.technology.split(', ').slice(0, 3).map((tech, i) => (
                <span 
                  key={i}
                  className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
          
          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-3">
              {/* Stars */}
              {project.stars > 0 && (
                <span className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {project.stars}
                </span>
              )}
              
              {/* Type */}
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                {project.type}
              </span>
            </div>
            
            {/* Links */}
            <div className="flex items-center gap-1">
              {project.githubUrl && (
                <a 
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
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
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProjectsPage({ projects }) {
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
        // Active projects (date === 'now') always come first
        if (a.date === 'now' && b.date !== 'now') return -1;
        if (b.date === 'now' && a.date !== 'now') return 1;
        
        // Parse dates - handle YYYY-MM format by appending -01
        const parseDate = (dateStr) => {
          if (!dateStr || dateStr === 'now') return null;
          // Handle YYYY-MM format
          if (dateStr.length === 7) {
            return new Date(`${dateStr}-01`);
          }
          return new Date(dateStr);
        };
        
        const dateA = parseDate(a.date);
        const dateB = parseDate(b.date);
        
        // Both have valid dates - sort newest first
        if (dateA && dateB) {
          return dateB - dateA;
        }
        
        // One has date, one doesn't - the one with date comes first
        if (dateA && !dateB) return -1;
        if (!dateA && dateB) return 1;
        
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
    <>
      <Head title="Projects">
        <meta name="description" content="A collection of my projects, apps, libraries, and experiments." />
      </Head>

      <PageLayout
        meta={{
          title: 'Projects',
          subtitle: 'Things I\'ve built, from apps to libraries to experiments',
        }}
      >
        {/* Search and Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
            />
          </div>
          
          <div className="flex gap-2">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 pr-8 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 appearance-none cursor-pointer"
              >
                <option value="all">All Projects</option>
                <option value="featured">Featured</option>
                <option value="apps">Apps</option>
                <option value="libraries">Libraries</option>
                <option value="tools">Tools</option>
                <option value="experiments">Experiments</option>
              </select>
            </div>
            
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              <option value="date">Newest First</option>
              <option value="stars">Most Stars</option>
              <option value="name">Name</option>
            </select>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          {/* Project Count */}
          <div className="mb-6 text-sm text-slate-500 dark:text-slate-500">
            {filteredProjects.length} projects
          </div>

          {/* Masonry Grid */}
          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredProjects.map((project, index) => (
              <ProjectCard key={project.name} project={project} index={index} />
            ))}
          </div>

          {/* Empty State */}
          {filteredProjects.length === 0 && (
            <div className="text-center py-20">
              <span className="text-6xl mb-4 block">🔍</span>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                No projects found
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                Try adjusting your search or filters
              </p>
            </div>
          )}
        </div>
      </PageLayout>
    </>
  );
}

export async function getStaticProps() {
  const projects = (await import('../../repos.js')).default;
  return {
    props: {
      projects
    }
  };
}
