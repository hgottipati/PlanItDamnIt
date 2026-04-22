import { useState, useRef, useCallback } from 'react';
import { X, Sparkles, Upload, FileText, Check, ChevronRight, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useCreateTrip } from '@/hooks/useTrips';
import { ymdFromDateLocal, ymdAddDays } from '@/lib/ymd';

interface ParsedTrip {
  title: string;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  people: string[];
  status: 'upcoming' | 'completed' | 'in-progress';
  itinerary: { day: string; activities: { text: string; hasPhoto: boolean }[] }[];
  notes: string[];
}

// ── iCal parser ───────────────────────────────────────────────────────────────
//
// Designed for real-world TripIt exports where a single logical trip spans
// many VEVENT segments (outbound flight, hotel, return flight, activity, …).
// The parser:
//   1. Tokenises VEVENTs into typed segments (flight/lodging/car/…)
//   2. Clusters segments into trips — by X-TRIPIT-TRIP-ID if present, else
//      by date proximity (≤ 36h gap = same trip)
//   3. Infers a human title + location per cluster (prefers the lodging city)
//   4. Builds a per-day itinerary with segment-type icons
//
// Also works for generic .ics files (Google/Apple Calendar) where each trip
// is already a single VEVENT — those end up as clusters of one segment with
// an empty itinerary, matching the old behaviour.

type SegmentType =
  | 'flight' | 'lodging' | 'car' | 'transit'
  | 'dining' | 'activity' | 'cruise' | 'note' | 'other';

interface IcsSegment {
  uid: string | null;
  tripId: string | null;
  type: SegmentType;
  summary: string;
  location: string | null;
  description: string | null;
  startDate: string | null;  // YYYY-MM-DD
  startTime: string | null;  // HH:MM (24h) or null for all-day
  endDate: string | null;
  endTime: string | null;
}

const SEGMENT_ICONS: Record<SegmentType, string> = {
  flight: '✈️',
  lodging: '🏨',
  car: '🚗',
  transit: '🚆',
  dining: '🍽️',
  activity: '🎟️',
  cruise: '🛳️',
  note: '📝',
  other: '📍',
};

/** Join ICS continuation lines (lines starting with a space or tab). */
function unfoldIcsLines(content: string): string[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  for (const line of lines) {
    if (/^[ \t]/.test(line) && out.length) out[out.length - 1] += line.slice(1);
    else out.push(line);
  }
  return out;
}

function decodeIcsText(v: string): string {
  return v
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

/** "20250612T134000Z" → date: "2025-06-12", time: "13:40" */
function parseIcsDateValue(raw: string): { date: string | null; time: string | null } {
  const digits = raw.replace(/[TZ]/g, '');
  if (digits.length < 8) return { date: null, time: null };
  const date = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  const time = digits.length >= 12
    ? `${digits.slice(8, 10)}:${digits.slice(10, 12)}`
    : null;
  return { date, time };
}

function classifySegment(categories: string, xSegType: string, summary: string): SegmentType {
  const hay = `${categories} ${xSegType} ${summary}`.toLowerCase();
  if (/\b(air|flight|airline)\b/.test(hay)) return 'flight';
  if (/\b(lodging|hotel|accommodation|airbnb|motel|resort|inn)\b/.test(hay)) return 'lodging';
  if (/\b(car\s*rental|rental\s*car|hertz|avis|enterprise|budget)\b/.test(hay)) return 'car';
  if (/\b(train|rail|bus|ferry|transit|transportation)\b/.test(hay)) return 'transit';
  if (/\b(restaurant|dining|meal|reservation)\b/.test(hay)) return 'dining';
  if (/\bcruise\b/.test(hay)) return 'cruise';
  if (/\b(activity|tour|ticket|meeting|concert|show|event)\b/.test(hay)) return 'activity';
  if (/\b(note|directions?|map|parking)\b/.test(hay)) return 'note';
  return 'other';
}

function parseIcsSegments(content: string): IcsSegment[] {
  const lines = unfoldIcsLines(content);
  const segments: IcsSegment[] = [];
  let current: IcsSegment | null = null;
  let dtstartRaw = '';
  let dtendRaw = '';
  let categoriesRaw = '';
  let xSegType = '';

  for (const line of lines) {
    const upper = line.toUpperCase();

    if (upper.startsWith('BEGIN:VEVENT')) {
      current = {
        uid: null, tripId: null, type: 'other',
        summary: '', location: null, description: null,
        startDate: null, startTime: null, endDate: null, endTime: null,
      };
      dtstartRaw = ''; dtendRaw = ''; categoriesRaw = ''; xSegType = '';
      continue;
    }

    if (upper.startsWith('END:VEVENT')) {
      if (current) {
        const start = parseIcsDateValue(dtstartRaw);
        const end = parseIcsDateValue(dtendRaw);
        current.startDate = start.date;
        current.startTime = start.time;
        // RFC 5545: for all-day events (DATE values, no time component), DTEND
        // is the day AFTER the event ends. Normalize to the inclusive last day
        // so our status/display logic treats "trip ends on the 15th" as the 15th.
        let endDate = end.date ?? start.date;
        const isAllDay = !end.time && !start.time;
        if (isAllDay && end.date && start.date && end.date > start.date) {
          endDate = ymdAddDays(end.date, -1);
        }
        current.endDate = endDate;
        current.endTime = end.time;
        current.type = classifySegment(categoriesRaw, xSegType, current.summary);
        if (current.startDate && current.summary) segments.push(current);
      }
      current = null;
      continue;
    }

    if (!current) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx < 0) continue;
    const head = line.slice(0, colonIdx);
    const value = decodeIcsText(line.slice(colonIdx + 1));
    const nameUpper = head.split(';')[0].toUpperCase();

    switch (nameUpper) {
      case 'UID':         current.uid = value; break;
      case 'SUMMARY':     current.summary = value; break;
      case 'LOCATION':    current.location = value || null; break;
      case 'DESCRIPTION': current.description = value || null; break;
      case 'DTSTART':     dtstartRaw = value; break;
      case 'DTEND':       dtendRaw = value; break;
      case 'CATEGORIES':  categoriesRaw = value; break;
      case 'X-TRIPIT-SEGMENT-TYPE': xSegType = value; break;
      case 'X-TRIPIT-TRIP-ID':      current.tripId = value; break;
    }
  }

  return segments;
}

/**
 * Cluster segments into trips. Prefers X-TRIPIT-TRIP-ID grouping when it's
 * present on *any* segment; otherwise falls back to chronological grouping
 * where a gap of ≤ 36 hours between segments keeps them in the same trip.
 */
function clusterSegments(segments: IcsSegment[]): IcsSegment[][] {
  if (segments.length === 0) return [];

  const hasTripIds = segments.some(s => s.tripId);
  if (hasTripIds) {
    const groups = new Map<string, IcsSegment[]>();
    for (const s of segments) {
      const key = s.tripId ?? `__no_trip_id__${s.uid ?? Math.random()}`;
      const bucket = groups.get(key);
      if (bucket) bucket.push(s);
      else groups.set(key, [s]);
    }
    return [...groups.values()];
  }

  const sorted = [...segments].sort(
    (a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''),
  );
  const clusters: IcsSegment[][] = [];
  const GAP_MS = 36 * 60 * 60 * 1000;

  for (const seg of sorted) {
    const last = clusters[clusters.length - 1];
    if (!last) { clusters.push([seg]); continue; }
    const lastEnd = last.reduce((max, s) => {
      const candidate = s.endDate || s.startDate || '';
      return candidate > max ? candidate : max;
    }, last[0].endDate || last[0].startDate || '');
    const lastEndMs = new Date(lastEnd + 'T00:00:00').getTime();
    const thisStartMs = new Date((seg.startDate ?? '') + 'T00:00:00').getTime();
    if (thisStartMs - lastEndMs <= GAP_MS) last.push(seg);
    else clusters.push([seg]);
  }

  return clusters;
}

function formatTime12h(hm: string): string {
  const [h, m] = hm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = ((h + 11) % 12) + 1;
  return `${hour12}:${m.toString().padStart(2, '0')} ${period}`;
}

/** Turn one segment into 1–2 day-bucketed activities (lodging/car/cruise emit check-in + check-out). */
function emitActivities(s: IcsSegment): Array<{ date: string; text: string }> {
  if (!s.startDate) return [];
  const icon = SEGMENT_ICONS[s.type];
  const title = (s.summary || s.location || 'Event').trim();
  const startTimeStr = s.startTime ? ` · ${formatTime12h(s.startTime)}` : '';
  const endTimeStr = s.endTime ? ` · ${formatTime12h(s.endTime)}` : '';

  const isOvernight =
    (s.type === 'lodging' || s.type === 'car' || s.type === 'cruise') &&
    s.endDate && s.endDate > s.startDate;

  if (isOvernight) {
    return [
      { date: s.startDate, text: `${icon} Check in: ${title}${startTimeStr}` },
      { date: s.endDate!,  text: `${icon} Check out: ${title}${endTimeStr}` },
    ];
  }
  return [{ date: s.startDate, text: `${icon} ${title}${startTimeStr}` }];
}

function inferTripTitleAndLocation(cluster: IcsSegment[]): { title: string; location: string | null } {
  // Strongest signal: lodging event's LOCATION (usually "City, State").
  const lodging = cluster.find(s => s.type === 'lodging' && !!s.location);
  if (lodging?.location) {
    const city = lodging.location.split(',')[0].trim();
    return { title: city || lodging.location, location: lodging.location };
  }

  // Flight destination inferred from "Airline 482: SFO to JFK" / "... to New York, NY (JFK)".
  const flight = cluster.find(s => s.type === 'flight' && !!s.summary);
  if (flight?.summary) {
    const toMatch = flight.summary.match(/\bto\s+(.+?)(?:\s*\(|$)/i);
    if (toMatch) {
      const dest = toMatch[1].trim().replace(/,\s*[A-Z]{2}$/, '');
      if (dest.length >= 2) return { title: dest, location: dest };
    }
  }

  // Most common LOCATION across the cluster.
  const counts = new Map<string, number>();
  for (const s of cluster) {
    if (s.location) counts.set(s.location, (counts.get(s.location) ?? 0) + 1);
  }
  if (counts.size) {
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    return { title: top.split(',')[0].trim() || top, location: top };
  }

  const firstSummary = cluster[0].summary?.trim();
  return {
    title: firstSummary || `Trip ${cluster[0].startDate ?? ''}`.trim(),
    location: null,
  };
}

function buildTripFromCluster(cluster: IcsSegment[]): ParsedTrip {
  const sorted = [...cluster].sort(
    (a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''),
  );
  const startDate = sorted[0]?.startDate ?? null;
  const endDate = sorted.reduce<string | null>((max, s) => {
    const candidate = s.endDate || s.startDate;
    if (!candidate) return max;
    return !max || candidate > max ? candidate : max;
  }, null);

  const { title, location } = inferTripTitleAndLocation(sorted);

  // Use the USER'S LOCAL calendar day. `toISOString()` returns UTC, which flips
  // to "tomorrow" in the evening for anyone west of UTC and caused freshly-ended
  // trips to be misclassified as upcoming.
  const today = ymdFromDateLocal(new Date());
  const status: ParsedTrip['status'] =
    endDate && endDate < today ? 'completed' :
    startDate && startDate > today ? 'upcoming' :
    'in-progress';

  // Bucket activities by calendar day.
  const byDay = new Map<string, string[]>();
  for (const s of sorted) {
    for (const act of emitActivities(s)) {
      const bucket = byDay.get(act.date);
      if (bucket) bucket.push(act.text);
      else byDay.set(act.date, [act.text]);
    }
  }
  const itinerary: ParsedTrip['itinerary'] = [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, texts], idx) => ({
      day: `Day ${idx + 1} · ${new Date(date + 'T00:00:00')
        .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`,
      activities: texts.map(text => ({ text, hasPhoto: false })),
    }));

  // Single-segment clusters (typical for Google/Apple Calendar) → no noisy
  // 1-activity itinerary since the segment IS the trip.
  const finalItinerary = cluster.length > 1 ? itinerary : [];

  // Deduped descriptions preserved as trip notes.
  const seenNotes = new Set<string>();
  const notes: string[] = [];
  for (const s of sorted) {
    const n = s.description?.trim();
    if (!n || seenNotes.has(n)) continue;
    seenNotes.add(n);
    notes.push(n.slice(0, 1500));
  }

  return {
    title,
    location,
    start_date: startDate,
    end_date: endDate,
    people: [],
    status,
    itinerary: finalItinerary,
    notes,
  };
}

function parseICS(content: string): ParsedTrip[] {
  const segments = parseIcsSegments(content);
  const clusters = clusterSegments(segments);
  return clusters.map(buildTripFromCluster);
}

// ── AI text parser ────────────────────────────────────────────────────────────
async function parseViaAI(text: string): Promise<ParsedTrip[]> {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'parse-trip', text }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? 'AI parsing failed');
  return data.trips as ParsedTrip[];
}

// ── Trip preview card ─────────────────────────────────────────────────────────
function TripCard({ trip, selected, onToggle }: { trip: ParsedTrip; selected: boolean; onToggle: () => void }) {
  const nights = trip.start_date && trip.end_date
    ? Math.round((new Date(trip.end_date + 'T00:00:00').getTime() - new Date(trip.start_date + 'T00:00:00').getTime()) / 86400000)
    : null;

  return (
    <button onClick={onToggle}
      className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
        selected ? 'border-primary bg-primary/5' : 'border-border bg-[#F7F8FA] hover:border-primary/40'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
          selected ? 'bg-primary border-primary' : 'border-2 border-border bg-white'
        }`}>
          {selected && <Check className="w-3 h-3 text-white" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{trip.title}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {trip.location && <span className="text-xs text-muted-foreground">📍 {trip.location}</span>}
            {trip.start_date && (
              <span className="text-xs text-muted-foreground">
                📅 {new Date(trip.start_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                {nights ? ` · ${nights} nights` : ''}
              </span>
            )}
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              trip.status === 'completed'
                ? 'bg-green-100 text-green-700'
                : trip.status === 'in-progress'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {trip.status}
            </span>
          </div>
          {trip.itinerary.length > 0 && (
            <p className="text-xs text-muted-foreground mt-1">✓ {trip.itinerary.length} days of itinerary</p>
          )}
          {trip.notes.length > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">📝 {trip.notes[0]}</p>
          )}
        </div>
      </div>
    </button>
  );
}

// ── Main dialog ───────────────────────────────────────────────────────────────
interface Props { open: boolean; onClose: () => void; }

type Step = 'choose' | 'paste' | 'upload' | 'preview' | 'importing' | 'done';

export function ImportTripsDialog({ open, onClose }: Props) {
  const navigate = useNavigate();
  const createTrip = useCreateTrip();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>('choose');
  const [pasteText, setPasteText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedTrips, setParsedTrips] = useState<ParsedTrip[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [importedCount, setImportedCount] = useState(0);

  function reset() {
    setStep('choose'); setPasteText(''); setParsing(false);
    setParseError(null); setParsedTrips([]); setSelected(new Set()); setImportedCount(0);
  }

  function handleClose() { reset(); onClose(); }

  function toggleSelect(i: number) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  async function handleAIParse() {
    if (!pasteText.trim()) return;
    setParsing(true); setParseError(null);
    try {
      const trips = await parseViaAI(pasteText);
      if (trips.length === 0) throw new Error('No trips found in the text. Try adding more detail.');
      setParsedTrips(trips);
      setSelected(new Set(trips.map((_, i) => i)));
      setStep('preview');
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Parsing failed');
    } finally { setParsing(false); }
  }

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      const trips = parseICS(content);
      if (trips.length === 0) {
        setParseError('No trips found in the .ics file.');
        return;
      }
      setParsedTrips(trips);
      setSelected(new Set(trips.map((_, i) => i)));
      setParseError(null);
      setStep('preview');
    };
    reader.readAsText(file);
  }, []);

  async function handleImport() {
    const toImport = parsedTrips.filter((_, i) => selected.has(i));
    setStep('importing');
    let count = 0;
    for (const trip of toImport) {
      await createTrip.mutateAsync({
        title: trip.title,
        location: trip.location,
        start_date: trip.start_date,
        end_date: trip.end_date,
        people: trip.people,
        status: trip.status,
        itinerary: trip.itinerary,
        notes: trip.notes,
      });
      count++;
      setImportedCount(count);
    }
    setStep('done');
  }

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
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50 flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold">Import Past Trips</h2>
                <p className="text-xs text-muted-foreground mt-0.5">From Tripit, emails, booking sites, or any calendar app</p>
              </div>
              <button onClick={handleClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide">

              {/* Step: choose method */}
              {step === 'choose' && (
                <div className="p-5 space-y-3">
                  <button onClick={() => setStep('paste')}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-border hover:border-violet-400 hover:bg-violet-50 transition-all group text-left"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">Paste from anywhere (AI)</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Copy a Tripit page, email, or any itinerary text — AI extracts everything</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-violet-500" />
                  </button>

                  <button onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-border hover:border-primary hover:bg-primary/5 transition-all group text-left"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                      <Upload className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">Upload .ics calendar file</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        From TripIt, Google Calendar, or Apple Calendar. Flights, hotels, and activities are grouped into trips automatically.
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                  </button>

                  <input ref={fileInputRef} type="file" accept=".ics,.ical" className="hidden" onChange={handleFileUpload} />

                  {parseError && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      {parseError}
                    </div>
                  )}

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                    <p className="font-semibold">How to export from Tripit:</p>
                    <ol className="space-y-0.5 list-decimal list-inside">
                      <li>Go to tripit.com → your trip → Settings icon</li>
                      <li>Click "Export" → "iCalendar (.ics)"</li>
                      <li>Upload the file here, or copy the trip page and paste below</li>
                    </ol>
                  </div>
                </div>
              )}

              {/* Step: paste text */}
              {step === 'paste' && (
                <div className="p-5 space-y-4">
                  <button onClick={() => { setStep('choose'); setParseError(null); }}
                    className="text-xs text-primary hover:underline"
                  >← Back</button>
                  <div>
                    <label className="block text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">
                      Paste your trip info
                    </label>
                    <textarea
                      value={pasteText}
                      onChange={e => setPasteText(e.target.value)}
                      rows={12}
                      autoFocus
                      placeholder={`Paste anything here:
• A Tripit trip page (copy all text from your browser)
• A flight confirmation email
• A hotel booking confirmation
• An Airbnb itinerary
• Any travel summary text

AI will extract: trip name, dates, location, itinerary, booking notes...`}
                      className="w-full px-3 py-3 rounded-2xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 bg-muted/20 resize-none font-mono text-xs leading-relaxed"
                    />
                  </div>
                  {parseError && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      {parseError}
                    </div>
                  )}
                  <button onClick={handleAIParse} disabled={parsing || !pasteText.trim()}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-semibold text-sm shadow-md disabled:opacity-50"
                  >
                    {parsing ? <><Loader2 className="w-4 h-4 animate-spin" /> AI is parsing…</> : <><Sparkles className="w-4 h-4" /> Extract Trips with AI</>}
                  </button>
                </div>
              )}

              {/* Step: preview parsed trips */}
              {step === 'preview' && (
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Found {parsedTrips.length} trip{parsedTrips.length !== 1 ? 's' : ''}</p>
                    <button
                      onClick={() => setSelected(selected.size === parsedTrips.length ? new Set() : new Set(parsedTrips.map((_, i) => i)))}
                      className="text-xs text-primary hover:underline"
                    >
                      {selected.size === parsedTrips.length ? 'Deselect all' : 'Select all'}
                    </button>
                  </div>
                  {parsedTrips.map((trip, i) => (
                    <TripCard key={i} trip={trip} selected={selected.has(i)} onToggle={() => toggleSelect(i)} />
                  ))}
                </div>
              )}

              {/* Step: importing */}
              {step === 'importing' && (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="relative w-14 h-14">
                    <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
                    <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
                    <Upload className="absolute inset-0 m-auto w-5 h-5 text-primary" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-sm">Importing trips…</p>
                    <p className="text-xs text-muted-foreground mt-1">{importedCount} of {selected.size} done</p>
                  </div>
                </div>
              )}

              {/* Step: done */}
              {step === 'done' && (
                <div className="flex flex-col items-center justify-center py-16 gap-4 px-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                    <Check className="w-8 h-8 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xl font-bold mb-1">All done! 🎉</p>
                    <p className="text-muted-foreground text-sm">
                      {importedCount} trip{importedCount !== 1 ? 's' : ''} imported successfully
                    </p>
                  </div>
                  <div className="flex gap-2 w-full">
                    <button onClick={handleClose}
                      className="flex-1 py-3 rounded-2xl bg-muted font-semibold text-sm"
                    >Close</button>
                    <button onClick={() => { handleClose(); navigate('/trips'); }}
                      className="flex-1 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold text-sm shadow-md"
                    >View My Trips</button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer action for preview step */}
            {step === 'preview' && (
              <div className="flex gap-2 px-5 py-4 border-t border-border/50 flex-shrink-0">
                <button onClick={() => { setStep('choose'); setParsedTrips([]); }}
                  className="px-4 py-3 rounded-2xl bg-muted hover:bg-muted/70 text-sm font-medium"
                >Back</button>
                <button
                  onClick={handleImport}
                  disabled={selected.size === 0}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold text-sm shadow-md disabled:opacity-40"
                >
                  <Upload className="w-4 h-4" />
                  Import {selected.size} Trip{selected.size !== 1 ? 's' : ''}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
