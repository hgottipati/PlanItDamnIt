import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, MapPin, ExternalLink, Trash2, Globe, Map, ArrowRight, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useIdeas, useDeleteIdea } from '@/hooks/useIdeas';
import { useCreateTrip } from '@/hooks/useTrips';
import { AddIdeaDialog, CATEGORIES } from '../components/AddIdeaDialog';
import { EditIdeaDialog } from '../components/EditIdeaDialog';
import type { Idea } from '@/types/database';

function toFlag(code: string | null): string {
  if (!code || code.length !== 2) return '🌍';
  return code.toUpperCase().split('')
    .map(c => String.fromCodePoint(0x1F1E0 - 65 + c.charCodeAt(0)))
    .join('');
}

function getCategoryMeta(id: string) {
  return CATEGORIES.find(c => c.id === id) ?? { id, label: id, emoji: '📍' };
}

function IdeaCard({ idea, onDelete, onEdit }: { idea: Idea; onDelete: () => void; onEdit: () => void }) {
  const navigate = useNavigate();
  const createTrip = useCreateTrip();
  const deleteIdea = useDeleteIdea();
  const [showDelete, setShowDelete] = useState(false);
  const [converting, setConverting] = useState(false);

  const cat = getCategoryMeta(idea.category);
  const mapsUrl = idea.latitude && idea.longitude
    ? `https://www.google.com/maps/search/?api=1&query=${idea.latitude},${idea.longitude}`
    : idea.location
      ? `https://maps.google.com/?q=${encodeURIComponent(idea.location)}`
      : null;

  async function convertToTrip() {
    setConverting(true);
    const trip = await createTrip.mutateAsync({
      title: idea.title,
      location: idea.location,
      image_url: idea.image_url,
      latitude: idea.latitude,
      longitude: idea.longitude,
      status: 'upcoming',
      notes: idea.description ? [idea.description] : [],
    });
    // Delete the idea now that it's a trip
    await deleteIdea.mutateAsync(idea.id);
    navigate(`/trips/${trip.id}`);
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group relative cursor-pointer"
      onClick={onEdit}
    >
      {/* Image */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-primary/10 to-accent/10">
        {idea.image_url ? (
          <img src={idea.image_url} alt={idea.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-5xl">{toFlag(idea.country_code)}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* Category/tags */}
        <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm text-white text-xs font-medium">
          <span>{cat.emoji}</span>
          <span>{cat.label}</span>
        </div>

        {/* "Discovered" badge for swipe-sourced ideas */}
        {idea.source === 'discover' && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-primary shadow-sm">
            <Sparkles className="w-3 h-3" /> Discovered
          </div>
        )}

        {/* Delete button */}
        <button
          onClick={e => { e.stopPropagation(); setShowDelete(true); }}
          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Content */}
      <div className="p-3.5">
        <h3 className="font-bold text-sm mb-1 leading-tight">{idea.title}</h3>

        {idea.location && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{idea.location}</span>
            {idea.country_code && <span className="ml-auto flex-shrink-0">{toFlag(idea.country_code)}</span>}
          </div>
        )}

        {/* Tags */}
        {idea.tags && idea.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {idea.tags.slice(0, 3).map(tag => (
              <span key={tag} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">{tag}</span>
            ))}
            {idea.tags.length > 3 && <span className="text-xs text-muted-foreground">+{idea.tags.length - 3}</span>}
          </div>
        )}

        {idea.description && (
          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-2.5">{idea.description}</p>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
          {mapsUrl && (
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Map className="w-3.5 h-3.5" /> Maps
            </a>
          )}
          {idea.wiki_url && (
            <a href={idea.wiki_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="w-3 h-3" /> Wiki
            </a>
          )}
          <button
            onClick={e => { e.stopPropagation(); convertToTrip(); }}
            disabled={converting}
            className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-br from-primary to-accent text-white text-xs font-semibold hover:shadow-md transition-all disabled:opacity-50"
          >
            {converting ? 'Converting…' : <>Plan It <ArrowRight className="w-3 h-3" /></>}
          </button>
        </div>
      </div>

      {/* Delete confirm overlay */}
      <AnimatePresence>
        {showDelete && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-white/95 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center gap-3 p-4 z-10"
          >
            <p className="text-sm font-semibold text-center">Remove "{idea.title}"?</p>
            <div className="flex gap-2 w-full">
              <button onClick={() => setShowDelete(false)} className="flex-1 py-2 rounded-xl bg-muted text-sm font-medium">Keep</button>
              <button onClick={onDelete} className="flex-1 py-2 rounded-xl bg-red-600 text-white text-sm font-medium">Remove</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function IdeasWishlist() {
  const { data: ideas = [], isLoading } = useIdeas();
  const deleteIdea = useDeleteIdea();
  const [showAdd, setShowAdd] = useState(false);
  const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
  const [activeCategory, setActiveCategory] = useState('all');

  // Only show categories present in data
  const presentCategories = CATEGORIES.filter(c => ideas.some(i => i.category === c.id));

  const filtered = ideas.filter(idea =>
    activeCategory === 'all' || idea.category === activeCategory
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/50 safe-top"
      >
        <div className="max-w-7xl mx-auto px-4 pt-5 pb-3">
          <div className="flex items-start justify-between mb-4 gap-2">
            <div>
              <h1 className="text-2xl font-bold">Dream List</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                {ideas.length} place{ideas.length !== 1 ? 's' : ''} saved · tap "Plan It" to convert to a trip
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <Link
                  to="/ideas/discover"
                  className="flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white border border-border text-primary text-sm font-bold shadow-sm hover:shadow-md transition-shadow"
                >
                  <Sparkles className="w-4 h-4" /> Discover
                </Link>
              </motion.div>
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white text-sm font-bold shadow-md"
              >
                <Plus className="w-4 h-4" /> Add
              </motion.button>
            </div>
          </div>

          {/* Category filter — only if there are multiple categories */}
          {presentCategories.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                onClick={() => setActiveCategory('all')}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${activeCategory === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted/60 hover:bg-muted'}`}
              >
                <Globe className="w-3.5 h-3.5" /> All ({ideas.length})
              </button>
              {presentCategories.map(cat => {
                const count = ideas.filter(i => i.category === cat.id).length;
                return (
                  <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${activeCategory === cat.id ? 'bg-primary text-primary-foreground' : 'bg-muted/60 hover:bg-muted'}`}
                  >
                    {cat.emoji} {cat.label} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </motion.header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm animate-pulse">
                <div className="h-44 bg-muted" />
                <div className="p-3.5 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : ideas.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="text-6xl mb-4">✨</div>
            <h2 className="text-xl font-bold mb-2">Dream Big</h2>
            <p className="text-muted-foreground mb-6 max-w-xs">
              Save bucket list destinations. Swipe through Discover, paste a Google Maps link,
              or type a place name — then hit "Plan It" when you're ready.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 w-full max-w-sm">
              <Link
                to="/ideas/discover"
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-bold shadow-md"
              >
                <Sparkles className="w-5 h-5" /> Swipe Discover
              </Link>
              <button onClick={() => setShowAdd(true)}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white border border-border text-foreground font-bold shadow-sm hover:shadow-md transition-shadow"
              >
                <Plus className="w-5 h-5" /> Add Manually
              </button>
            </div>
          </motion.div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">No ideas in this category.</p>
            <button onClick={() => setActiveCategory('all')} className="text-primary text-sm mt-2 hover:underline">Show all</button>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <AnimatePresence mode="popLayout">
              {filtered.map(idea => (
                <div key={idea.id} className="relative">
                  <IdeaCard
                    idea={idea}
                    onDelete={() => deleteIdea.mutate(idea.id)}
                    onEdit={() => setEditingIdea(idea)}
                  />
                </div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <AddIdeaDialog open={showAdd} onClose={() => setShowAdd(false)} />
      <EditIdeaDialog idea={editingIdea} onClose={() => setEditingIdea(null)} />
    </div>
  );
}
