import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Car, Home, Cloud, Utensils, ShoppingBag, DollarSign,
  FileText, Phone, MapPin, Edit, Check, Plus, X, Sparkles, Loader2
} from 'lucide-react';
import type { TripDetails } from '@/types/database';

// ── Helpers ──────────────────────────────────────────────────────────────────

function SectionHeader({ icon: Icon, title, color, onEdit, onAIFill, aiLoading }: {
  icon: React.ElementType; title: string; color: string;
  onEdit?: () => void; onAIFill?: () => void; aiLoading?: boolean;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="w-3.5 h-3.5 text-white" />
        </div>
        <h3 className="font-bold text-sm">{title}</h3>
      </div>
      <div className="flex items-center gap-1">
        {onAIFill && (
          <button onClick={onAIFill} disabled={aiLoading}
            title="Fill with AI"
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-violet-600 hover:bg-violet-50 transition-colors disabled:opacity-50"
          >
            {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
          </button>
        )}
        {onEdit && (
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <Edit className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyState({ label, onEdit, onAIFill, aiLoading }: {
  label: string; onEdit?: () => void; onAIFill?: () => void; aiLoading?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <p className="text-xs text-muted-foreground italic">{label}</p>
      <div className="flex gap-2">
        {onAIFill && (
          <button onClick={onAIFill} disabled={aiLoading}
            className="flex items-center gap-1 text-xs text-violet-600 font-medium hover:underline disabled:opacity-50"
          >
            {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            AI Fill
          </button>
        )}
        {onEdit && (
          <button onClick={onEdit} className="text-xs text-primary font-medium hover:underline">+ Add</button>
        )}
      </div>
    </div>
  );
}

// ── Inline edit modal ─────────────────────────────────────────────────────────
function EditModal({ title, onClose, onSave, saving, children }: {
  title: string; onClose: () => void; onSave: () => void; saving?: boolean;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4"
      >
        <motion.div initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }} transition={{ type: 'spring', damping: 30 }}
          onClick={e => e.stopPropagation()}
          className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50 flex-shrink-0">
            <h3 className="font-bold">{title}</h3>
            <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-hide p-5 space-y-4">{children}</div>
          <div className="flex gap-2 px-5 py-4 border-t border-border/50 flex-shrink-0">
            <button onClick={onClose} className="flex-1 py-3 rounded-2xl bg-muted text-sm font-semibold">Cancel</button>
            <button onClick={onSave} disabled={saving}
              className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Section card wrapper ──────────────────────────────────────────────────────
function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-white rounded-2xl p-4 shadow-sm">{children}</div>;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

interface Props {
  details: TripDetails | null;
  onChange: (details: TripDetails) => void;
  saving?: boolean;
  onAIFillSection?: (section: string) => void;
  aiLoadingSection?: string | null;
}

export function TripDetailSections({ details, onChange, saving, onAIFillSection, aiLoadingSection }: Props) {
  const d = details ?? {};
  const [editing, setEditing] = useState<string | null>(null);

  // Packing list local checked state (session only — stored back to details.packed on toggle)
  function togglePacked(item: string) {
    const packed = d.packed ?? [];
    const next = packed.includes(item) ? packed.filter(p => p !== item) : [...packed, item];
    onChange({ ...d, packed: next });
  }

  // ── Getting There ───────────────────────────────────────────────────────────
  const [gtForm, setGtForm] = useState(d.getting_there ?? {});
  function saveGettingThere() {
    onChange({ ...d, getting_there: gtForm });
    setEditing(null);
  }

  // ── Accommodation ───────────────────────────────────────────────────────────
  const [accoForm, setAccoForm] = useState<TripDetails['accommodation']>(d.accommodation ?? []);
  function saveAcco() {
    onChange({ ...d, accommodation: (accoForm ?? []).filter(a => a.name.trim()) });
    setEditing(null);
  }

  // ── Weather ─────────────────────────────────────────────────────────────────
  const [wxForm, setWxForm] = useState(d.weather ?? {});
  function saveWeather() {
    onChange({ ...d, weather: wxForm });
    setEditing(null);
  }

  // ── Dining ──────────────────────────────────────────────────────────────────
  const [diningForm, setDiningForm] = useState<TripDetails['dining']>(d.dining ?? []);
  function saveDining() {
    onChange({ ...d, dining: diningForm?.filter(r => r.name.trim()) });
    setEditing(null);
  }

  // ── Packing list ────────────────────────────────────────────────────────────
  const [packingInput, setPackingInput] = useState('');
  const [packingItems, setPackingItems] = useState<string[]>(d.packing_list ?? []);
  function savePackingList() {
    onChange({ ...d, packing_list: packingItems });
    setEditing(null);
  }

  // ── Budget ──────────────────────────────────────────────────────────────────
  const [budgetForm, setBudgetForm] = useState(d.budget ?? { total_estimated: 0, currency: 'USD', breakdown: [] });
  function saveBudget() {
    const total = (budgetForm.breakdown ?? []).reduce((s, b) => s + (b.amount || 0), 0);
    onChange({ ...d, budget: { ...budgetForm, total_estimated: total } });
    setEditing(null);
  }

  // ── Permits ─────────────────────────────────────────────────────────────────
  const [permitsText, setPermitsText] = useState((d.permits ?? []).join('\n'));
  function savePermits() {
    onChange({ ...d, permits: permitsText.split('\n').map(s => s.trim()).filter(Boolean) });
    setEditing(null);
  }

  // ── Emergency ───────────────────────────────────────────────────────────────
  const [emForm, setEmForm] = useState(d.emergency ?? {});
  function saveEmergency() {
    onChange({ ...d, emergency: emForm });
    setEditing(null);
  }

  // ── Nearby ──────────────────────────────────────────────────────────────────
  const [nearbyForm, setNearbyForm] = useState<TripDetails['nearby']>(d.nearby ?? []);
  function saveNearby() {
    onChange({ ...d, nearby: nearbyForm?.filter(n => n.name.trim()) });
    setEditing(null);
  }

  const aiFor = (s: string) => aiLoadingSection === s;
  const aiAction = (s: string) => onAIFillSection ? () => onAIFillSection(s) : undefined;

  return (
    <>
      <div className="space-y-4">

        {/* ── About ── */}
        {d.about && (
          <Card>
            <SectionHeader icon={MapPin} title="About This Spot" color="bg-[#5BA8D9]" onEdit={() => setEditing('about')} />
            <p className="text-sm text-foreground/75 leading-relaxed">{d.about}</p>
          </Card>
        )}

        {/* ── Getting There ── */}
        <Card>
          <SectionHeader icon={Car} title="Getting There" color="bg-[#3B9B7E]"
            onEdit={() => { setGtForm(d.getting_there ?? {}); setEditing('getting_there'); }}
            onAIFill={aiAction('getting_there')} aiLoading={aiFor('getting_there')}
          />
          {!d.getting_there?.drive_time && !d.getting_there?.directions ? (
            <EmptyState label="No travel info yet" onEdit={() => { setGtForm({}); setEditing('getting_there'); }} onAIFill={aiAction('getting_there')} aiLoading={aiFor('getting_there')} />
          ) : (
            <div className="space-y-2.5">
              {d.getting_there?.drive_time && (
                <div className="flex items-start gap-2">
                  <span className="text-base">🚗</span>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Drive Time</p>
                    <p className="text-sm">{d.getting_there.drive_time}{d.getting_there.distance ? ` · ${d.getting_there.distance}` : ''}</p>
                  </div>
                </div>
              )}
              {d.getting_there?.directions && (
                <div className="flex items-start gap-2">
                  <span className="text-base">🗺️</span>
                  <div><p className="text-xs font-semibold text-muted-foreground">Route</p><p className="text-sm leading-relaxed">{d.getting_there.directions}</p></div>
                </div>
              )}
              {d.getting_there?.parking && (
                <div className="flex items-start gap-2">
                  <span className="text-base">🅿️</span>
                  <div><p className="text-xs font-semibold text-muted-foreground">Parking</p><p className="text-sm">{d.getting_there.parking}</p></div>
                </div>
              )}
              {d.getting_there?.nearest_airport && (
                <div className="flex items-start gap-2">
                  <span className="text-base">✈️</span>
                  <div><p className="text-xs font-semibold text-muted-foreground">Nearest Airport</p><p className="text-sm">{d.getting_there.nearest_airport}</p></div>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* ── Where to Stay ── */}
        <Card>
          <SectionHeader icon={Home} title="Where to Stay" color="bg-[#F4A261]"
            onEdit={() => { setAccoForm(d.accommodation ?? []); setEditing('accommodation'); }}
            onAIFill={aiAction('accommodation')} aiLoading={aiFor('accommodation')}
          />
          {!d.accommodation?.length ? (
            <EmptyState label="No accommodation added yet" onEdit={() => { setAccoForm([{ name: '' }]); setEditing('accommodation'); }} onAIFill={aiAction('accommodation')} aiLoading={aiFor('accommodation')} />
          ) : (
            <div className="space-y-3">
              {d.accommodation.map((a, i) => (
                <div key={i} className="bg-[#F7F8FA] rounded-xl p-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-sm">{a.name}</p>
                      {a.type && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F4A261]/20 text-[#F4A261] capitalize">{a.type}</span>}
                    </div>
                  </div>
                  <div className="mt-2 space-y-1">
                    {a.address && <p className="text-xs text-muted-foreground">📍 {a.address}</p>}
                    {(a.check_in || a.check_out) && <p className="text-xs text-muted-foreground">🕐 Check-in: {a.check_in ?? '—'} · Check-out: {a.check_out ?? '—'}</p>}
                    {a.confirmation && <p className="text-xs font-mono bg-white rounded-lg px-2 py-1 mt-1">Confirmation: {a.confirmation}</p>}
                    {a.notes && <p className="text-xs text-muted-foreground italic mt-1">{a.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── Weather ── */}
        <Card>
          <SectionHeader icon={Cloud} title="Weather & Climate" color="bg-[#5BA8D9]"
            onEdit={() => { setWxForm(d.weather ?? {}); setEditing('weather'); }}
            onAIFill={aiAction('weather')} aiLoading={aiFor('weather')}
          />
          {!d.weather?.summary ? (
            <EmptyState label="No weather info" onEdit={() => { setWxForm({}); setEditing('weather'); }} onAIFill={aiAction('weather')} aiLoading={aiFor('weather')} />
          ) : (
            <div className="space-y-2">
              {d.weather.temperature && <p className="text-lg font-bold">{d.weather.temperature}</p>}
              <p className="text-sm text-foreground/75 leading-relaxed">{d.weather.summary}</p>
              {d.weather.tips?.length && (
                <ul className="space-y-1 mt-2">
                  {d.weather.tips.map((t, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <span className="flex-shrink-0">☁️</span>{t}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>

        {/* ── Packing List ── */}
        <Card>
          <SectionHeader icon={ShoppingBag} title="Packing List" color="bg-[#E76F51]"
            onEdit={() => { setPackingItems(d.packing_list ?? []); setEditing('packing'); }}
            onAIFill={aiAction('packing')} aiLoading={aiFor('packing')}
          />
          {!d.packing_list?.length ? (
            <EmptyState label="No packing list yet" onEdit={() => { setPackingItems([]); setEditing('packing'); }} onAIFill={aiAction('packing')} aiLoading={aiFor('packing')} />
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground">{(d.packed ?? []).length} of {d.packing_list.length} packed</p>
                <div className="h-1.5 flex-1 mx-3 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-[#E76F51] rounded-full transition-all"
                    style={{ width: `${d.packing_list.length ? ((d.packed ?? []).length / d.packing_list.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {d.packing_list.map((item, i) => {
                  const isPacked = (d.packed ?? []).includes(item);
                  return (
                    <button key={i} onClick={() => togglePacked(item)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-left transition-all ${isPacked ? 'bg-green-50 text-green-700' : 'bg-[#F7F8FA] hover:bg-muted/60'}`}
                    >
                      <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${isPacked ? 'bg-green-500' : 'border border-border bg-white'}`}>
                        {isPacked && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <span className={isPacked ? 'line-through' : ''}>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* ── Dining ── */}
        <Card>
          <SectionHeader icon={Utensils} title="Where to Eat" color="bg-[#7BC9B3]"
            onEdit={() => { setDiningForm(d.dining ?? []); setEditing('dining'); }}
            onAIFill={aiAction('dining')} aiLoading={aiFor('dining')}
          />
          {!d.dining?.length ? (
            <EmptyState label="No dining recommendations yet" onEdit={() => { setDiningForm([{ name: '', meal: 'dinner' }]); setEditing('dining'); }} onAIFill={aiAction('dining')} aiLoading={aiFor('dining')} />
          ) : (
            <div className="space-y-2">
              {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map(meal => {
                const items = d.dining?.filter(r => r.meal === meal || (!r.meal && meal === 'dinner'));
                if (!items?.length) return null;
                return (
                  <div key={meal}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5 capitalize">{meal}</p>
                    {items.map((r, i) => (
                      <div key={i} className="flex items-start gap-2 py-1.5">
                        <span className="text-base">{meal === 'breakfast' ? '☕' : meal === 'lunch' ? '🥗' : meal === 'snack' ? '🍎' : '🍽️'}</span>
                        <div>
                          <p className="text-sm font-medium">{r.name}</p>
                          {r.address && <p className="text-xs text-muted-foreground">{r.address}</p>}
                          {r.notes && <p className="text-xs text-muted-foreground italic">{r.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* ── Budget ── */}
        <Card>
          <SectionHeader icon={DollarSign} title="Budget Estimate" color="bg-[#A78BFA]"
            onEdit={() => { setBudgetForm(d.budget ?? { total_estimated: 0, currency: 'USD', breakdown: [] }); setEditing('budget'); }}
            onAIFill={aiAction('budget')} aiLoading={aiFor('budget')}
          />
          {!d.budget?.breakdown?.length ? (
            <EmptyState label="No budget estimate yet" onEdit={() => { setBudgetForm({ total_estimated: 0, currency: 'USD', breakdown: [] }); setEditing('budget'); }} onAIFill={aiAction('budget')} aiLoading={aiFor('budget')} />
          ) : (
            <div>
              <div className="flex items-baseline gap-1 mb-3">
                <span className="text-2xl font-bold">${d.budget.total_estimated?.toLocaleString()}</span>
                <span className="text-sm text-muted-foreground">estimated total</span>
              </div>
              <div className="space-y-1.5">
                {d.budget.breakdown?.map((b, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-foreground/75">{b.category}{b.notes ? ` (${b.notes})` : ''}</span>
                    <span className="font-semibold tabular-nums">${b.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* ── Permits & Documents ── */}
        <Card>
          <SectionHeader icon={FileText} title="Permits & Documents" color="bg-[#F59E0B]"
            onEdit={() => { setPermitsText((d.permits ?? []).join('\n')); setEditing('permits'); }}
            onAIFill={aiAction('permits')} aiLoading={aiFor('permits')}
          />
          {!d.permits?.length ? (
            <EmptyState label="No permits listed" onEdit={() => { setPermitsText(''); setEditing('permits'); }} onAIFill={aiAction('permits')} aiLoading={aiFor('permits')} />
          ) : (
            <ul className="space-y-1.5">
              {d.permits.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-[#F59E0B] font-bold flex-shrink-0 mt-0.5">✓</span>{p}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* ── Emergency ── */}
        <Card>
          <SectionHeader icon={Phone} title="Emergency Info" color="bg-red-500"
            onEdit={() => { setEmForm(d.emergency ?? {}); setEditing('emergency'); }}
            onAIFill={aiAction('emergency')} aiLoading={aiFor('emergency')}
          />
          {!d.emergency?.contacts?.length && !d.emergency?.nearest_hospital ? (
            <EmptyState label="No emergency contacts added" onEdit={() => { setEmForm({}); setEditing('emergency'); }} onAIFill={aiAction('emergency')} aiLoading={aiFor('emergency')} />
          ) : (
            <div className="space-y-2.5">
              {d.emergency?.contacts?.map((c, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-red-500 text-base flex-shrink-0">📞</span>
                  <div>
                    <p className="text-sm font-semibold">{c.name}</p>
                    {c.phone && <p className="text-sm text-muted-foreground font-mono">{c.phone}</p>}
                    {c.notes && <p className="text-xs text-muted-foreground">{c.notes}</p>}
                  </div>
                </div>
              ))}
              {d.emergency?.nearest_hospital && (
                <div className="flex items-start gap-2 pt-1 border-t border-border/40">
                  <span className="text-base flex-shrink-0">🏥</span>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Nearest Hospital</p>
                    <p className="text-sm">{d.emergency.nearest_hospital}</p>
                  </div>
                </div>
              )}
              {d.emergency?.notes && <p className="text-xs text-muted-foreground italic border-t border-border/40 pt-2 mt-1">{d.emergency.notes}</p>}
            </div>
          )}
        </Card>

        {/* ── Nearby ── */}
        {(d.nearby?.length || onAIFillSection) && (
          <Card>
            <SectionHeader icon={MapPin} title="Nearby Attractions" color="bg-[#3B9B7E]"
              onEdit={() => { setNearbyForm(d.nearby ?? []); setEditing('nearby'); }}
              onAIFill={aiAction('nearby')} aiLoading={aiFor('nearby')}
            />
            {!d.nearby?.length ? (
              <EmptyState label="No nearby spots listed" onEdit={() => { setNearbyForm([{ name: '' }]); setEditing('nearby'); }} onAIFill={aiAction('nearby')} aiLoading={aiFor('nearby')} />
            ) : (
              <div className="space-y-2.5">
                {d.nearby.map((n, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-base flex-shrink-0">📍</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold">{n.name}</p>
                        {n.distance && <span className="text-xs text-muted-foreground">{n.distance}</span>}
                      </div>
                      {n.description && <p className="text-xs text-muted-foreground">{n.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>

      {/* ═══ EDIT MODALS ═══════════════════════════════════════════════════ */}

      {editing === 'about' && (
        <EditModal title="About This Spot" onClose={() => setEditing(null)} onSave={() => { onChange({ ...d }); setEditing(null); }}>
          <textarea value={d.about ?? ''} onChange={e => onChange({ ...d, about: e.target.value })} rows={5}
            className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
          />
        </EditModal>
      )}

      {editing === 'getting_there' && (
        <EditModal title="Getting There" onClose={() => setEditing(null)} onSave={saveGettingThere}>
          {[
            { key: 'drive_time', label: 'Drive Time', placeholder: 'e.g. 2 hrs 30 min' },
            { key: 'distance', label: 'Distance', placeholder: 'e.g. 145 miles' },
            { key: 'directions', label: 'Route / Directions', placeholder: 'Key highways, turns, landmarks' },
            { key: 'parking', label: 'Parking', placeholder: 'Fees, location, tips' },
            { key: 'nearest_airport', label: 'Nearest Airport', placeholder: 'SEA — Seattle-Tacoma, 1.5 hr' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">{label}</label>
              <input type="text" value={(gtForm as Record<string, string>)[key] ?? ''} placeholder={placeholder}
                onChange={e => setGtForm({ ...gtForm, [key]: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
              />
            </div>
          ))}
        </EditModal>
      )}

      {editing === 'accommodation' && (
        <EditModal title="Where to Stay" onClose={() => setEditing(null)} onSave={saveAcco}>
          {accoForm?.map((a, i) => (
            <div key={i} className="bg-[#F7F8FA] rounded-2xl p-4 space-y-3 relative">
              <button onClick={() => setAccoForm(accoForm.filter((_, j) => j !== i))}
                className="absolute top-3 right-3 w-6 h-6 rounded-full bg-red-100 text-red-500 flex items-center justify-center">
                <X className="w-3 h-3" />
              </button>
              {[
                { key: 'name', label: 'Name *', placeholder: 'Hotel / Campsite / Airbnb name' },
                { key: 'type', label: 'Type', placeholder: 'hotel / campsite / airbnb / hostel' },
                { key: 'address', label: 'Address', placeholder: 'Full address' },
                { key: 'check_in', label: 'Check-in Time', placeholder: '3:00 PM' },
                { key: 'check_out', label: 'Check-out Time', placeholder: '11:00 AM' },
                { key: 'confirmation', label: 'Confirmation #', placeholder: 'Booking reference' },
                { key: 'notes', label: 'Notes', placeholder: 'Tips, rules, access codes' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground">{label}</label>
                  <input type="text" value={(a as Record<string, string>)[key] ?? ''} placeholder={placeholder}
                    onChange={e => setAccoForm(accoForm.map((x, j) => j === i ? { ...x, [key]: e.target.value } : x))}
                    className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                  />
                </div>
              ))}
            </div>
          ))}
          <button onClick={() => setAccoForm([...(accoForm ?? []), { name: '' }])}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl border-2 border-dashed border-border hover:border-primary text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <Plus className="w-4 h-4" /> Add another
          </button>
        </EditModal>
      )}

      {editing === 'weather' && (
        <EditModal title="Weather & Climate" onClose={() => setEditing(null)} onSave={saveWeather}>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Temperature Range</label>
            <input type="text" value={wxForm.temperature ?? ''} placeholder="e.g. 55–75°F"
              onChange={e => setWxForm({ ...wxForm, temperature: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Weather Summary</label>
            <textarea value={wxForm.summary ?? ''} rows={3} placeholder="What to expect during the trip"
              onChange={e => setWxForm({ ...wxForm, summary: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Tips (one per line)</label>
            <textarea value={(wxForm.tips ?? []).join('\n')} rows={3} placeholder="Bring layers&#10;Chance of afternoon rain"
              onChange={e => setWxForm({ ...wxForm, tips: e.target.value.split('\n') })}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
            />
          </div>
        </EditModal>
      )}

      {editing === 'packing' && (
        <EditModal title="Packing List" onClose={() => setEditing(null)} onSave={savePackingList}>
          <div className="flex gap-2">
            <input type="text" value={packingInput} placeholder="Add item…"
              onChange={e => setPackingInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (packingInput.trim()) { setPackingItems(p => [...p, packingInput.trim()]); setPackingInput(''); } } }}
              className="flex-1 px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
            />
            <button onClick={() => { if (packingInput.trim()) { setPackingItems(p => [...p, packingInput.trim()]); setPackingInput(''); } }}
              className="px-3 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
            ><Plus className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {packingItems.map((item, i) => (
              <div key={i} className="flex items-center justify-between bg-[#F7F8FA] px-3 py-2 rounded-xl">
                <span className="text-sm truncate">{item}</span>
                <button onClick={() => setPackingItems(packingItems.filter((_, j) => j !== i))}
                  className="text-muted-foreground hover:text-red-500 ml-2 flex-shrink-0">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Press Enter to add. Reorder by editing the list.</p>
        </EditModal>
      )}

      {editing === 'dining' && (
        <EditModal title="Where to Eat" onClose={() => setEditing(null)} onSave={saveDining}>
          {diningForm?.map((r, i) => (
            <div key={i} className="bg-[#F7F8FA] rounded-2xl p-4 space-y-2.5 relative">
              <button onClick={() => setDiningForm(diningForm.filter((_, j) => j !== i))}
                className="absolute top-3 right-3 w-6 h-6 rounded-full bg-red-100 text-red-500 flex items-center justify-center">
                <X className="w-3 h-3" />
              </button>
              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Name *</label>
                <input type="text" value={r.name} placeholder="Restaurant / café name"
                  onChange={e => setDiningForm(diningForm.map((x, j) => j === i ? { ...x, name: e.target.value } : x))}
                  className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Meal</label>
                <select value={r.meal ?? 'dinner'}
                  onChange={e => setDiningForm(diningForm.map((x, j) => j === i ? { ...x, meal: e.target.value } : x))}
                  className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none bg-white"
                >
                  {['breakfast', 'lunch', 'dinner', 'snack'].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Address / Area</label>
                <input type="text" value={r.address ?? ''} placeholder="City or address"
                  onChange={e => setDiningForm(diningForm.map((x, j) => j === i ? { ...x, address: e.target.value } : x))}
                  className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Notes</label>
                <input type="text" value={r.notes ?? ''} placeholder="Why it's worth it"
                  onChange={e => setDiningForm(diningForm.map((x, j) => j === i ? { ...x, notes: e.target.value } : x))}
                  className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                />
              </div>
            </div>
          ))}
          <button onClick={() => setDiningForm([...(diningForm ?? []), { name: '', meal: 'dinner' }])}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl border-2 border-dashed border-border hover:border-primary text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <Plus className="w-4 h-4" /> Add restaurant
          </button>
        </EditModal>
      )}

      {editing === 'budget' && (
        <EditModal title="Budget Estimate" onClose={() => setEditing(null)} onSave={saveBudget}>
          <div className="space-y-2">
            {(budgetForm.breakdown ?? []).map((b, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="text" value={b.category} placeholder="Category"
                  onChange={e => setBudgetForm({ ...budgetForm, breakdown: budgetForm.breakdown?.map((x, j) => j === i ? { ...x, category: e.target.value } : x) })}
                  className="flex-1 px-3 py-2 rounded-xl border border-border text-sm focus:outline-none bg-muted/20"
                />
                <span className="text-muted-foreground">$</span>
                <input type="number" value={b.amount} min={0}
                  onChange={e => setBudgetForm({ ...budgetForm, breakdown: budgetForm.breakdown?.map((x, j) => j === i ? { ...x, amount: Number(e.target.value) } : x) })}
                  className="w-24 px-3 py-2 rounded-xl border border-border text-sm focus:outline-none bg-muted/20 text-right"
                />
                <button onClick={() => setBudgetForm({ ...budgetForm, breakdown: budgetForm.breakdown?.filter((_, j) => j !== i) })}
                  className="text-muted-foreground hover:text-red-500"><X className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setBudgetForm({ ...budgetForm, breakdown: [...(budgetForm.breakdown ?? []), { category: '', amount: 0 }] })}
              className="text-sm text-primary hover:underline flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add line item
            </button>
          </div>
          <div className="pt-2 border-t border-border/50 flex justify-between text-sm font-bold">
            <span>Total</span>
            <span>${(budgetForm.breakdown ?? []).reduce((s, b) => s + (b.amount || 0), 0).toLocaleString()}</span>
          </div>
        </EditModal>
      )}

      {editing === 'permits' && (
        <EditModal title="Permits & Documents" onClose={() => setEditing(null)} onSave={savePermits}>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">One permit / document per line</label>
            <textarea value={permitsText} rows={8}
              placeholder={"Discover Pass (required for parking)\nCampsite reservation confirmation\nPassport (if international)\nTrail permit"}
              onChange={e => setPermitsText(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
            />
          </div>
        </EditModal>
      )}

      {editing === 'emergency' && (
        <EditModal title="Emergency Info" onClose={() => setEditing(null)} onSave={saveEmergency}>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Emergency Contacts</label>
            {(emForm.contacts ?? []).map((c, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input type="text" value={c.name} placeholder="Name / Organization"
                  onChange={e => setEmForm({ ...emForm, contacts: emForm.contacts?.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })}
                  className="flex-1 px-3 py-2 rounded-xl border border-border text-sm focus:outline-none bg-muted/20"
                />
                <input type="text" value={c.phone ?? ''} placeholder="Phone"
                  onChange={e => setEmForm({ ...emForm, contacts: emForm.contacts?.map((x, j) => j === i ? { ...x, phone: e.target.value } : x) })}
                  className="w-36 px-3 py-2 rounded-xl border border-border text-sm focus:outline-none bg-muted/20"
                />
                <button onClick={() => setEmForm({ ...emForm, contacts: emForm.contacts?.filter((_, j) => j !== i) })}
                  className="text-muted-foreground hover:text-red-500"><X className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setEmForm({ ...emForm, contacts: [...(emForm.contacts ?? []), { name: '', phone: '' }] })}
              className="text-sm text-primary hover:underline flex items-center gap-1 mb-3">
              <Plus className="w-3.5 h-3.5" /> Add contact
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Nearest Hospital</label>
            <input type="text" value={emForm.nearest_hospital ?? ''} placeholder="Hospital name, City — X min drive"
              onChange={e => setEmForm({ ...emForm, nearest_hospital: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">Safety Notes</label>
            <textarea value={emForm.notes ?? ''} rows={3} placeholder="Important safety notes for this trip"
              onChange={e => setEmForm({ ...emForm, notes: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-muted/20 resize-none"
            />
          </div>
        </EditModal>
      )}

      {editing === 'nearby' && (
        <EditModal title="Nearby Attractions" onClose={() => setEditing(null)} onSave={saveNearby}>
          {nearbyForm?.map((n, i) => (
            <div key={i} className="bg-[#F7F8FA] rounded-2xl p-4 space-y-2.5 relative">
              <button onClick={() => setNearbyForm(nearbyForm.filter((_, j) => j !== i))}
                className="absolute top-3 right-3 w-6 h-6 rounded-full bg-red-100 text-red-500 flex items-center justify-center">
                <X className="w-3 h-3" />
              </button>
              {[
                { key: 'name', label: 'Name', placeholder: 'Attraction name' },
                { key: 'distance', label: 'Distance / Drive Time', placeholder: '30 min' },
                { key: 'description', label: 'Why Visit', placeholder: 'What makes it worth the trip' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground">{label}</label>
                  <input type="text" value={(n as Record<string, string>)[key] ?? ''} placeholder={placeholder}
                    onChange={e => setNearbyForm(nearbyForm.map((x, j) => j === i ? { ...x, [key]: e.target.value } : x))}
                    className="w-full px-3 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                  />
                </div>
              ))}
            </div>
          ))}
          <button onClick={() => setNearbyForm([...(nearbyForm ?? []), { name: '' }])}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl border-2 border-dashed border-border hover:border-primary text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <Plus className="w-4 h-4" /> Add attraction
          </button>
        </EditModal>
      )}
    </>
  );
}
