import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { X, MapPin, ExternalLink, Trash2, ArrowRight, Map } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useUpdateIdea, useDeleteIdea } from '@/hooks/useIdeas';
import { useCreateTrip } from '@/hooks/useTrips';
import { useNavigate } from 'react-router-dom';
import type { Idea } from '@/types/database';

interface EditIdeaDialogProps {
  idea: Idea | null;
  onClose: () => void;
}

const TAG_SUGGESTIONS = ['Beach', 'Mountains', 'Road Trip', 'Food', 'Culture', 'Adventure', 'Relaxation', 'Family', 'Solo', 'Budget', 'Luxury', 'Nature'];

function toFlag(code: string | null): string {
  if (!code || code.length !== 2) return '🌍';
  return code.toUpperCase().split('').map(c => String.fromCodePoint(0x1F1E0 - 65 + c.charCodeAt(0))).join('');
}

export function EditIdeaDialog({ idea, onClose }: EditIdeaDialogProps) {
  const updateIdea = useUpdateIdea();
  const deleteIdea = useDeleteIdea();
  const createTrip = useCreateTrip();
  const navigate = useNavigate();
  const tagInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [converting, setConverting] = useState(false);

  useEffect(() => {
    if (idea) {
      setTitle(idea.title);
      setCategory(idea.category ?? '');
      setTags(idea.tags ?? []);
      setTagInput('');
      setNotes(idea.notes ?? '');
      setImageUrl(idea.image_url ?? '');
      setDescription(idea.description ?? '');
      setShowDeleteConfirm(false);
    }
  }, [idea]);

  function addTag(value: string) {
    const t = value.trim();
    if (t && !tags.includes(t)) setTags(prev => [...prev, t]);
    setTagInput('');
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput); }
    else if (e.key === 'Backspace' && !tagInput && tags.length > 0) setTags(prev => prev.slice(0, -1));
  }

  async function handleSave() {
    if (!idea) return;
    await updateIdea.mutateAsync({
      id: idea.id,
      title: title.trim(),
      category: category.trim() || 'international',
      tags,
      notes: notes.trim() || null,
      image_url: imageUrl.trim() || null,
      description: description.trim() || null,
    });
    onClose();
  }

  async function handleDelete() {
    if (!idea) return;
    await deleteIdea.mutateAsync(idea.id);
    onClose();
  }

  async function handleConvert() {
    if (!idea) return;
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
    await deleteIdea.mutateAsync(idea.id);
    navigate(`/trips/${trip.id}`);
  }

  const previewImage = imageUrl || idea?.image_url;
  const mapsUrl = idea?.latitude && idea?.longitude
    ? `https://www.google.com/maps/search/?api=1&query=${idea.latitude},${idea.longitude}`
    : idea?.location ? `https://maps.google.com/?q=${encodeURIComponent(idea.location)}` : null;

  return (
    <AnimatePresence>
      {idea && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border/50 flex-shrink-0">
              <h2 className="text-lg font-bold">Edit Idea</h2>
              <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {/* Hero image */}
              {previewImage && (
                <div className="relative h-40">
                  <img src={previewImage} alt={title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  {idea.country_code && (
                    <span className="absolute bottom-3 right-3 text-2xl">{toFlag(idea.country_code)}</span>
                  )}
                </div>
              )}

              <div className="p-5 space-y-4">
                {/* Location info row */}
                {idea.location && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4 flex-shrink-0 text-primary" />
                    <span className="flex-1 truncate">{idea.location}</span>
                    {mapsUrl && (
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-primary hover:underline flex-shrink-0"
                      >
                        <Map className="w-3.5 h-3.5" /> Maps
                      </a>
                    )}
                    {idea.wiki_url && (
                      <a href={idea.wiki_url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground flex-shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Wiki
                      </a>
                    )}
                  </div>
                )}

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Title</label>
                  <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">Tags</label>
                  <div
                    className="min-h-[42px] flex flex-wrap gap-1.5 px-3 py-2 rounded-xl border border-border bg-muted/20 cursor-text focus-within:ring-2 focus-within:ring-primary/30"
                    onClick={() => tagInputRef.current?.focus()}
                  >
                    {tags.map(tag => (
                      <span key={tag} className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                        {tag}
                        <button type="button" onClick={() => setTags(t => t.filter(x => x !== tag))} className="hover:text-red-500">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    <input
                      ref={tagInputRef} value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      onBlur={() => tagInput.trim() && addTag(tagInput)}
                      placeholder={tags.length === 0 ? 'Type a tag and press Enter' : ''}
                      className="flex-1 min-w-[120px] text-sm bg-transparent outline-none placeholder:text-muted-foreground/50"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {TAG_SUGGESTIONS.filter(s => !tags.includes(s)).slice(0, 6).map(s => (
                      <button key={s} type="button" onClick={() => addTag(s)}
                        className="px-2.5 py-1 rounded-full bg-muted/60 hover:bg-muted text-xs text-muted-foreground"
                      >+ {s}</button>
                    ))}
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Category</label>
                  <input type="text" value={category} onChange={e => setCategory(e.target.value)}
                    placeholder="e.g. international, beach, adventure…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Notes</label>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                    placeholder="Best time to visit, what to do, who to go with…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Description <span className="font-normal normal-case text-muted-foreground">(from Wikipedia)</span></label>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}
                    placeholder="A description of the place…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
                  />
                </div>

                {/* Image URL */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Cover Image URL</label>
                  <input type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
                  />
                </div>

                {/* Actions */}
                <div className="pt-1 space-y-2">
                  <div className="flex gap-2">
                    <button type="button" onClick={onClose}
                      className="flex-1 py-3 rounded-2xl bg-muted font-semibold text-sm"
                    >Cancel</button>
                    <button type="button" onClick={handleSave} disabled={updateIdea.isPending || !title.trim()}
                      className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-50"
                    >
                      {updateIdea.isPending ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>

                  <button type="button" onClick={handleConvert} disabled={converting}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold text-sm shadow-md disabled:opacity-50"
                  >
                    {converting ? 'Converting…' : <><span>Plan It — Convert to Trip</span><ArrowRight className="w-4 h-4" /></>}
                  </button>

                  {!showDeleteConfirm ? (
                    <button type="button" onClick={() => setShowDeleteConfirm(true)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-red-500 text-sm font-medium hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" /> Remove from Wishlist
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setShowDeleteConfirm(false)}
                        className="flex-1 py-2.5 rounded-2xl bg-muted text-sm font-medium"
                      >Keep</button>
                      <button type="button" onClick={handleDelete} disabled={deleteIdea.isPending}
                        className="flex-1 py-2.5 rounded-2xl bg-red-600 text-white text-sm font-semibold"
                      >
                        {deleteIdea.isPending ? 'Removing…' : 'Yes, Remove'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
