import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { X, Search, Loader2, MapPin, Instagram, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useCreateIdea } from '@/hooks/useIdeas';
import { useCreateTrip } from '@/hooks/useTrips';
import { usePlanIdea } from '@/hooks/useAI';
import type { IdeaInsert } from '@/types/database';

interface AddIdeaDialogProps {
  open: boolean;
  onClose: () => void;
}

export const CATEGORIES = [
  { id: 'domestic', label: 'Domestic', emoji: '🗺️' },
  { id: 'international', label: 'International', emoji: '✈️' },
  { id: 'beach', label: 'Beach', emoji: '🏖️' },
  { id: 'adventure', label: 'Adventure', emoji: '🏔️' },
  { id: 'city', label: 'City Break', emoji: '🏙️' },
  { id: 'nature', label: 'Nature', emoji: '🌿' },
  { id: 'culture', label: 'Food & Culture', emoji: '🍜' },
];

const TAG_SUGGESTIONS = [
  'Beach', 'Mountains', 'Road Trip', 'Food', 'Culture', 'Adventure',
  'Relaxation', 'Family', 'Solo', 'Budget', 'Luxury', 'Nature',
  'Water Sports', 'Skiing', 'Camping', 'Backpacking', 'Cruise',
];

interface NominatimResult {
  place_id: number;
  display_name: string;
  name: string;
  lat: string;
  lon: string;
  type: string;
  class: string;
  address?: {
    country?: string;
    country_code?: string;
    city?: string;
    state?: string;
    town?: string;
  };
}

interface WikiResult {
  title: string;
  type?: string;
  extract: string;
  thumbnail?: { source: string };
  content_urls?: { desktop: { page: string } };
}

function toFlag(code: string): string {
  if (!code || code.length !== 2) return '🌍';
  return code.toUpperCase().split('')
    .map(c => String.fromCodePoint(0x1F1E0 - 65 + c.charCodeAt(0)))
    .join('');
}

function parseGoogleMapsUrl(input: string): string | null {
  if (!input.includes('google.com/maps') && !input.includes('maps.app.goo.gl') && !input.includes('maps.google')) return null;
  const placeMatch = input.match(/maps\/place\/([^/@?]+)/);
  if (placeMatch) return decodeURIComponent(placeMatch[1]).replace(/\+/g, ' ');
  const qMatch = input.match(/[?&]q=([^&]+)/);
  if (qMatch) return decodeURIComponent(qMatch[1]).replace(/\+/g, ' ');
  const coordMatch = input.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) return `${coordMatch[1]},${coordMatch[2]}`;
  return null;
}

function autoCategory(countryCode: string | undefined, placeType: string): string {
  if (countryCode?.toLowerCase() === 'us') return 'domestic';
  const beach = ['beach', 'bay', 'coast', 'island', 'archipelago'];
  if (beach.some(b => placeType.toLowerCase().includes(b))) return 'beach';
  const nature = ['peak', 'mountain', 'park', 'forest', 'lake', 'valley', 'glacier'];
  if (nature.some(n => placeType.toLowerCase().includes(n))) return 'nature';
  const city = ['city', 'town', 'municipality', 'capital'];
  if (city.some(c => placeType.toLowerCase().includes(c))) return 'city';
  return 'international';
}

interface SelectedLocation {
  result: NominatimResult;
  wikiData: WikiResult | null;
}

export function AddIdeaDialog({ open, onClose }: AddIdeaDialogProps) {
  const createIdea = useCreateIdea();
  const createTrip = useCreateTrip();
  const planIdea = usePlanIdea();
  const navigate = useNavigate();
  const [aiPlanning, setAiPlanning] = useState(false);
  const [showDaysInput, setShowDaysInput] = useState(false);
  const [aiDays, setAiDays] = useState(3);
  const tagInputRef = useRef<HTMLInputElement>(null);

  // Core form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [notes, setNotes] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');

  // Location (optional)
  const [showLocationSearch, setShowLocationSearch] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locationResults, setLocationResults] = useState<NominatimResult[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [loadingWiki, setLoadingWiki] = useState(false);

  function handleClose() {
    setTitle(''); setCategory(''); setTags([]); setTagInput('');
    setNotes(''); setCustomImageUrl('');
    setShowLocationSearch(false); setLocationQuery('');
    setLocationResults([]); setSelectedLocation(null);
    setShowDaysInput(false); setAiDays(3);
    onClose();
  }

  // Debounced auto-search — fires 420ms after the user stops typing
  useEffect(() => {
    const q = locationQuery.trim();
    if (!q || selectedLocation) return;
    const timer = setTimeout(async () => {
      const parsedQuery = parseGoogleMapsUrl(q) ?? q;
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(parsedQuery)}&limit=6&addressdetails=1`,
          { headers: { 'Accept-Language': 'en' } }
        );
        setLocationResults(await res.json() as NominatimResult[]);
      } catch { setLocationResults([]); }
      finally { setSearching(false); }
    }, 420);
    return () => clearTimeout(timer);
  }, [locationQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSelectLocation(result: NominatimResult) {
    // Auto-fill title if empty
    const placeName = result.name || result.display_name.split(',')[0];
    if (!title.trim()) setTitle(placeName);
    if (!category) setCategory(autoCategory(result.address?.country_code, result.type + ' ' + result.class));
    setLocationResults([]);
    setLoadingWiki(true);
    let wikiData: WikiResult | null = null;
    try {
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(placeName)}`);
      if (res.ok) {
        const data = await res.json() as WikiResult;
        if (data.type !== 'disambiguation') wikiData = data;
      }
    } catch { /* silent */ }
    setLoadingWiki(false);
    setSelectedLocation({ result, wikiData });
    setShowLocationSearch(false); // collapse after selecting
  }

  function clearLocation() {
    setSelectedLocation(null);
    setLocationQuery('');
    setLocationResults([]);
  }

  function addTag(value: string) {
    const t = value.trim();
    if (t && !tags.includes(t)) setTags(prev => [...prev, t]);
    setTagInput('');
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput); }
    else if (e.key === 'Backspace' && !tagInput && tags.length > 0) setTags(prev => prev.slice(0, -1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const loc = selectedLocation?.result;
    const wiki = selectedLocation?.wikiData;
    const imageUrl = customImageUrl.trim() || wiki?.thumbnail?.source || null;

    const idea: IdeaInsert = {
      title: title.trim(),
      location: loc
        ? [loc.address?.city || loc.address?.town || loc.name, loc.address?.state, loc.address?.country].filter(Boolean).join(', ')
        : null,
      country: loc?.address?.country ?? null,
      country_code: loc?.address?.country_code?.toUpperCase() ?? null,
      category: category.trim() || 'wishlist',
      tags,
      image_url: imageUrl,
      description: wiki?.extract?.slice(0, 500) ?? null,
      notes: notes.trim() || null,
      latitude: loc ? parseFloat(loc.lat) : null,
      longitude: loc ? parseFloat(loc.lon) : null,
      wiki_url: wiki?.content_urls?.desktop?.page ?? null,
      status: 'wishlist',
    };
    await createIdea.mutateAsync(idea);
    // (normal save — if aiPlanning is true the flow continues below)
    handleClose();
  }

  const previewImage = customImageUrl || selectedLocation?.wikiData?.thumbnail?.source;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50 flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold">Add to Wishlist</h2>
                <p className="text-xs text-muted-foreground mt-0.5">A place, an activity, an experience — anything you want to do</p>
              </div>
              <button onClick={handleClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
              <div className="p-5 space-y-4">

                {/* Title — primary field, always first */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">
                    What do you want to do? *
                  </label>
                  <input
                    type="text" value={title} onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Cruise to Mexico, Surfing lessons, Camping trip, Japan…"
                    required autoFocus
                    className="w-full px-3 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 placeholder:text-muted-foreground/60"
                  />
                </div>

                {/* Location — optional, collapsible */}
                <div className="rounded-2xl border border-border/60 overflow-hidden">
                  {selectedLocation ? (
                    /* Selected location summary */
                    <div className="p-3">
                      {previewImage && (
                        <div className="relative h-28 rounded-xl overflow-hidden mb-2.5">
                          <img src={previewImage} alt={title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl flex-shrink-0">{toFlag(selectedLocation.result.address?.country_code ?? '')}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{selectedLocation.result.name || selectedLocation.result.display_name.split(',')[0]}</p>
                            <p className="text-xs text-muted-foreground truncate">{selectedLocation.result.display_name}</p>
                          </div>
                        </div>
                        <button type="button" onClick={clearLocation}
                          className="text-xs text-muted-foreground hover:text-red-500 flex-shrink-0 transition-colors"
                        >Remove</button>
                      </div>
                      {selectedLocation.wikiData?.extract && (
                        <p className="text-xs text-muted-foreground mt-2 leading-relaxed line-clamp-2">
                          {selectedLocation.wikiData.extract}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Toggle button */}
                      <button
                        type="button"
                        onClick={() => setShowLocationSearch(v => !v)}
                        className="w-full flex items-center justify-between px-4 py-3 text-sm text-muted-foreground hover:bg-muted/30 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          <span className="font-medium">Add location <span className="font-normal">(optional)</span></span>
                          <span className="text-xs">— paste Google Maps link or search</span>
                        </span>
                        {showLocationSearch ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      <AnimatePresence>
                        {showLocationSearch && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden border-t border-border/40"
                          >
                            <div className="p-3">
                              <div className="relative">
                                {searching
                                  ? <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-primary animate-spin" />
                                  : <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                                }
                                <input
                                  autoFocus
                                  type="text" value={locationQuery}
                                  onChange={e => { setLocationQuery(e.target.value); setLocationResults([]); }}
                                  onKeyDown={e => e.key === 'Enter' && e.preventDefault()}
                                  placeholder="Type a place, country, region, Google Maps URL…"
                                  className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                              </div>

                              {/* Dropdown results */}
                              <AnimatePresence>
                                {locationResults.length > 0 && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                                    className="mt-1.5 rounded-xl border border-border bg-white shadow-lg overflow-hidden"
                                  >
                                    {locationResults.map((r, i) => (
                                      <button key={r.place_id} type="button" onClick={() => handleSelectLocation(r)}
                                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-primary/5 text-left transition-colors ${i > 0 ? 'border-t border-border/40' : ''}`}
                                      >
                                        <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                        <div className="min-w-0 flex-1">
                                          <div className="text-sm font-medium truncate">{r.name || r.display_name.split(',')[0]}</div>
                                          <div className="text-xs text-muted-foreground truncate">{r.display_name}</div>
                                        </div>
                                        {r.address?.country_code && (
                                          <span className="text-base flex-shrink-0">{toFlag(r.address.country_code)}</span>
                                        )}
                                      </button>
                                    ))}
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {loadingWiki && (
                                <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> Fetching info…
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  )}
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
                      placeholder={tags.length === 0 ? 'Type a tag, press Enter…' : ''}
                      className="flex-1 min-w-[120px] text-sm bg-transparent outline-none placeholder:text-muted-foreground/50"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {TAG_SUGGESTIONS.filter(s => !tags.includes(s)).slice(0, 9).map(s => (
                      <button key={s} type="button" onClick={() => addTag(s)}
                        className="px-2.5 py-1 rounded-full bg-muted/60 hover:bg-muted text-xs text-muted-foreground transition-colors"
                      >+ {s}</button>
                    ))}
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Category <span className="font-normal normal-case">(optional)</span></label>
                  <input type="text" value={category} onChange={e => setCategory(e.target.value)}
                    placeholder="e.g. international, beach, adventure, activity…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Notes <span className="font-normal normal-case">(optional)</span></label>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
                    placeholder="Why you want to do this, when, with who…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
                  />
                </div>

                {/* Custom image */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Cover Image URL <span className="font-normal normal-case">(optional)</span></label>
                  <input type="url" value={customImageUrl} onChange={e => setCustomImageUrl(e.target.value)}
                    placeholder="https://…"
                    className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
                  />
                  {previewImage && (
                    <img src={previewImage} alt="" className="mt-2 h-24 w-full object-cover rounded-xl" />
                  )}
                </div>

                {/* Stubs */}
                <div className="flex gap-2">
                  <button type="button" disabled
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed border-border/60 text-muted-foreground opacity-50 cursor-not-allowed text-xs"
                  >
                    <Instagram className="w-3.5 h-3.5" /> Instagram
                    <span className="ml-1 bg-muted px-1.5 py-0.5 rounded text-[10px]">Soon</span>
                  </button>
                  {/* AI Plan — step 1: click to reveal days input, step 2: generate */}
                  {!showDaysInput ? (
                    <button type="button"
                      disabled={!title.trim()}
                      onClick={() => setShowDaysInput(true)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-semibold text-xs disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI: Make it a Trip
                    </button>
                  ) : (
                    <div className="flex-1 flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground whitespace-nowrap">Days:</span>
                      <input
                        type="number" min={1} max={30}
                        value={aiDays}
                        onChange={e => setAiDays(Math.max(1, Math.min(30, Number(e.target.value))))}
                        onKeyDown={e => e.key === 'Enter' && e.preventDefault()}
                        className="w-14 px-2 py-1.5 rounded-lg border border-violet-300 bg-violet-50 text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-violet-400"
                        autoFocus
                      />
                      <button type="button"
                        disabled={aiPlanning}
                        onClick={async () => {
                          if (!title.trim()) return;
                          setAiPlanning(true);
                          try {
                            const loc = selectedLocation?.result;
                            const wiki = selectedLocation?.wikiData;
                            const imageUrl = customImageUrl.trim() || wiki?.thumbnail?.source || null;
                            const locationStr = loc
                              ? [loc.address?.city || loc.address?.town || loc.name, loc.address?.state, loc.address?.country].filter(Boolean).join(', ')
                              : null;
                            const itinerary = await planIdea.generate({
                              title: `${title.trim()} (${aiDays} days)`,
                              location: locationStr,
                              description: wiki?.extract?.slice(0, 300) ?? notes.trim() ?? null,
                              tags,
                            });
                            const trip = await createTrip.mutateAsync({
                              title: title.trim(),
                              location: locationStr,
                              image_url: imageUrl,
                              latitude: loc ? parseFloat(loc.lat) : null,
                              longitude: loc ? parseFloat(loc.lon) : null,
                              status: 'upcoming',
                              itinerary: itinerary ?? [],
                              notes: wiki?.extract ? [wiki.extract.slice(0, 400)] : [],
                            });
                            handleClose();
                            navigate(`/trips/${trip.id}`);
                          } catch { /* error visible on trip detail */ }
                          finally { setAiPlanning(false); }
                        }}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-semibold text-xs disabled:opacity-50 hover:shadow-md transition-all"
                      >
                        {aiPlanning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        {aiPlanning ? 'Planning…' : 'Generate'}
                      </button>
                      <button type="button" onClick={() => setShowDaysInput(false)}
                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Submit */}
                <div className="flex gap-2 pt-1 pb-2">
                  <button type="button" onClick={handleClose} className="flex-1 py-3 rounded-2xl bg-muted font-semibold text-sm">Cancel</button>
                  <button type="submit" disabled={createIdea.isPending || !title.trim()}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold text-sm shadow-md disabled:opacity-50"
                  >
                    {createIdea.isPending ? 'Saving…' : 'Add to Wishlist'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
