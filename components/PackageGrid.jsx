import { motion } from 'framer-motion';
import { Github, Star, ArrowUpRight, Package } from 'react-bootstrap-icons';
import { useState } from 'react';

function generateColor(name) {
  const colors = [
    'bg-blue-500',
    'bg-teal-500',
    'bg-violet-500',
    'bg-rose-500',
    'bg-amber-500',
    'bg-emerald-500',
    'bg-cyan-500',
    'bg-fuchsia-500',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function PackageCard({ pkg, index }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const colorClass = generateColor(pkg.name);
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: index * 0.03 }}
      whileHover={{ scale: 1.02 }}
      className="group relative"
    >
      <div className="bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border)] p-4 hover:border-[var(--color-accent)] hover:shadow-md transition-all duration-200">
        {/* Header */}
        <div className="flex items-start gap-3 mb-3">
          {/* Emoji/Icon */}
          <div className={`w-10 h-10 rounded-lg ${colorClass} flex items-center justify-center flex-shrink-0`}>
            <span className="text-xl">{pkg.emoji || '📦'}</span>
          </div>
          
          {/* Title & Stars */}
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-[var(--color-text-primary)] text-sm truncate">
              {pkg.name}
            </h4>
            <div className="flex items-center gap-2 mt-0.5">
              {pkg.stars > 0 && (
                <span className="flex items-center gap-1 text-xs text-[var(--color-text-tertiary)]">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {pkg.stars}
                </span>
              )}
              <span className="text-xs text-[var(--color-text-tertiary)]">
                {pkg.technology?.split(',')[0]}
              </span>
            </div>
          </div>
          
          {/* Link */}
          {pkg.githubUrl && (
            <a
              href={pkg.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Github className="w-4 h-4" />
            </a>
          )}
        </div>
        
        {/* Description */}
        <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2 mb-3 leading-relaxed">
          {pkg.description || 'No description available'}
        </p>
        
        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border-subtle)]">
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--color-accent-subtle)] text-[var(--color-accent)]">
            {pkg.type}
          </span>
          
          {pkg.landingPage && (
            <a
              href={pkg.landingPage}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-accent)] transition-colors"
            >
              Docs <ArrowUpRight className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function PackageGrid({ packages }) {
  const [search, setSearch] = useState('');
  
  const filteredPackages = packages.filter(pkg => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      pkg.name.toLowerCase().includes(searchLower) ||
      (pkg.description && pkg.description.toLowerCase().includes(searchLower)) ||
      (pkg.technology && pkg.technology.toLowerCase().includes(searchLower))
    );
  });
  
  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search packages..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md px-4 py-2.5 rounded-lg bg-[var(--color-bg-card)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] text-sm"
        />
      </div>
      
      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredPackages.map((pkg, index) => (
          <PackageCard key={pkg.name} pkg={pkg} index={index} />
        ))}
      </div>
      
      {/* Empty State */}
      {filteredPackages.length === 0 && (
        <div className="text-center py-12">
          <Package className="w-12 h-12 mx-auto mb-3 text-[var(--color-text-tertiary)]" />
          <p className="text-[var(--color-text-secondary)]">No packages found</p>
        </div>
      )}
    </div>
  );
}
