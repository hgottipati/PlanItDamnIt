import { useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MapPin, CheckSquare, Lightbulb, Camera, Map, ArrowRight, Star, Clock, ChevronRight } from 'lucide-react';

// ── Curated WA/Seattle content ───────────────────────────────────────────────

const destinations = [
  {
    name: 'Seattle & Space Needle',
    tag: 'City · Today',
    distance: '0 mi',
    emoji: '🌊',
    color: 'from-[#2E86C1] to-[#5DADE2]',
    image: 'https://images.unsplash.com/photo-1575783970733-1aaedde1db74?w=700&h=500&fit=crop',
    desc: 'Pike Place Market, ferry views, fresh seafood & the iconic Space Needle backdrop.',
  },
  {
    name: 'Mount Rainier',
    tag: 'Nature · 1.5 hr',
    distance: '90 mi',
    emoji: '🏔️',
    color: 'from-[#1E8449] to-[#52BE80]',
    image: 'https://images.unsplash.com/photo-1542684710-d9ce791b2724?w=700&h=500&fit=crop',
    desc: 'Wildflower meadows, glaciers, and alpine trails with the best summit views in the PNW.',
  },
  {
    name: 'Snoqualmie Falls',
    tag: 'Day Trip · 45 min',
    distance: '30 mi',
    emoji: '💧',
    color: 'from-[#5B2C6F] to-[#A569BD]',
    image: 'https://images.unsplash.com/photo-1565118531796-763e5082d113?w=700&h=500&fit=crop',
    desc: 'A 268-ft waterfall just east of Seattle. Trail Twin Peaks fans will recognize instantly.',
  },
  {
    name: 'Olympic Peninsula',
    tag: 'Weekend · 3 hr',
    distance: '150 mi',
    emoji: '🌲',
    color: 'from-[#1A5276] to-[#2980B9]',
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=700&h=500&fit=crop',
    desc: 'Hoh Rain Forest, Hurricane Ridge, Ruby Beach. Three ecosystems in one epic loop.',
  },
  {
    name: 'San Juan Islands',
    tag: 'Overnight · Ferry',
    distance: '80 mi',
    emoji: '⛵',
    color: 'from-[#0E6655] to-[#1ABC9C]',
    image: '/images/sanjuan.webp',
    desc: 'Whale watching, kayaking, lavender farms and the slowest, most beautiful ferry rides.',
  },
  {
    name: 'Leavenworth',
    tag: 'Weekend · 2.5 hr',
    distance: '130 mi',
    emoji: '🏘️',
    color: 'from-[#7B241C] to-[#E74C3C]',
    image: 'https://images.unsplash.com/photo-1605540436563-5bca919ae766?w=700&h=500&fit=crop',
    desc: 'Bavarian village in the Cascades. World-class hiking, rafting, and bratwurst.',
  },
  {
    name: 'North Cascades',
    tag: 'Camping · 2.5 hr',
    distance: '120 mi',
    emoji: '⛰️',
    color: 'from-[#145A32] to-[#27AE60]',
    image: 'https://images.unsplash.com/photo-1540206395-68808572332f?w=700&h=500&fit=crop',
    desc: 'The American Alps. Diablo Lake turquoise water, backcountry trails, zero crowds.',
  },
  {
    name: 'Rattlesnake Ledge',
    tag: 'Hike · 45 min',
    distance: '25 mi',
    emoji: '🥾',
    color: 'from-[#784212] to-[#D4AC0D]',
    image: 'https://images.unsplash.com/photo-1595248571539-802dabea26f8?w=700&h=500&fit=crop',
    desc: '4 mi round-trip hike rewarding you with sweeping views of the Cascade foothills.',
  },
];

const seattleItinerary = [
  {
    day: 'Friday Evening',
    emoji: '🌆',
    activities: [
      'Check in at Hotel 1000 or a Capitol Hill Airbnb',
      'Dinner at Canlis or Spinasse for pasta that changes you',
      'Drinks at Canon — 3,000+ whisky bottles on the wall',
      'Stroll Melrose Ave and catch the city lights from Cal Anderson Park',
    ],
  },
  {
    day: 'Saturday',
    emoji: '☕',
    activities: [
      'Pike Place Market at 8am before the crowds — watch the fish throw',
      'First Starbucks on Pike St for the gram, then Victrola for the coffee',
      'Ferry to Bainbridge Island — 35 min, incredible sound views, free on foot',
      'Lunch in Winslow, walk the waterfront, ferry back by 3pm',
      'Kerry Park at golden hour — best Space Needle + Mt. Rainier shot',
      'Dinner on Capitol Hill: Altura or Bar Sajor',
    ],
  },
  {
    day: 'Sunday',
    emoji: '🌲',
    activities: [
      'Drive to Snoqualmie Falls (45 min) — coffee at Fall City first',
      'Short hike to the lower viewpoint',
      'Head to North Bend: "Twin Peaks" diner and Rattlesnake Ledge trailhead',
      '4 mi hike to Rattlesnake Ledge — views in every direction',
      'Drive back via I-90, stop at Mercer Island for waterfront dinner',
    ],
  },
];

const thingsToDo = [
  { emoji: '🐟', title: 'Pike Place Market', type: 'Must-do', time: 'Morning', desc: 'Fish throws, flower stalls, first Starbucks, the gum wall. Allow 2 hrs.' },
  { emoji: '🚢', title: 'Ferry to Bainbridge', type: 'Views', time: 'Afternoon', desc: '35-min crossing with mountain + city panoramas. Free on foot, $10 with a car.' },
  { emoji: '🎵', title: 'Museum of Pop Culture', type: 'Culture', time: 'Rainy Day', desc: "Jimi Hendrix's guitar collection, Nirvana exhibit, horror film hall. Frank Gehry building." },
  { emoji: '🌁', title: 'Kerry Park View', type: 'Photo Spot', time: 'Golden Hour', desc: 'The shot. Space Needle framed by downtown with Mt. Rainier on a clear day.' },
  { emoji: '🧗', title: 'Rattlesnake Ledge', type: 'Hike', time: 'All Day', desc: '4 mi round-trip, 1,100 ft gain. Best bang-for-effort hike within 30 min of Seattle.' },
  { emoji: '🍷', title: 'Woodinville Wineries', type: 'Tasting', time: 'Weekend', desc: '100+ wineries in one zip code. Chateau Ste. Michelle, DeLille, àMaurice — go wine tasting.' },
  { emoji: '🌊', title: 'Kayak the Sound', type: 'Water', time: 'Morning', desc: 'Launch from Agua Verde or Moss Bay. Paddle under the I-90 bridge with mountain views.' },
  { emoji: '⛷️', title: 'Snoqualmie Pass', type: 'Winter', time: 'Weekend', desc: '52 runs, 2,000 ft vertical, 50 min from Seattle. Best quick ski day in the PNW.' },
  { emoji: '🌿', title: 'Hoh Rain Forest', type: 'Nature', time: 'Overnight', desc: "One of the world's few temperate rainforests. Hall of Mosses trail is otherworldly." },
  { emoji: '🦭', title: 'San Juan Whale Watch', type: 'Wildlife', time: 'Summer', desc: 'Orca pods reliably spotted June–Sept around Friday Harbor. Bring binoculars.' },
  { emoji: '🍣', title: 'Seattle Sushi Scene', type: 'Food', time: 'Dinner', desc: "Shiro's, Nishino, and Japonessa. Seattle's proximity to Pacific salmon makes it top-tier." },
  { emoji: '🏔️', title: 'Sunrise at Rainier', type: 'Epic', time: 'Early', desc: 'Drive to Sunrise visitor center (6,400 ft). Best views of the glaciers, no hiking required.' },
];

const features = [
  { icon: MapPin, title: 'Plan Trips', description: 'Build detailed itineraries, add people, dates and everything you need.', color: 'from-[#5BA8D9] to-[#88C8E8]' },
  { icon: CheckSquare, title: 'Track Tasks', description: "Never forget to book the campsite. Stay on top of every trip detail.", color: 'from-primary to-accent' },
  { icon: Map, title: 'Visual Map', description: 'See all your adventures on a beautiful interactive map.', color: 'from-[#3B9B7E] to-[#7BC9B3]' },
  { icon: Lightbulb, title: 'Dream List', description: 'Save bucket list destinations and convert them to trips when ready.', color: 'from-[#F4A261] to-[#E76F51]' },
  { icon: Camera, title: 'Memories', description: 'Completed trips become memories. Relive every adventure.', color: 'from-[#E76F51] to-[#F4A261]' },
];

// ── Component ────────────────────────────────────────────────────────────────

export function LandingPage() {
  const [activeDay, setActiveDay] = useState(0);

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Nav */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/50 safe-top"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🌲</span>
            <span className="text-xl font-bold tracking-tight">PlanItDamnIt</span>
          </div>
          <Link to="/login"
            className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-gradient-to-br from-primary to-accent text-white shadow-md hover:shadow-lg transition-all"
          >
            Sign In
          </Link>
        </div>
      </motion.nav>

      {/* ── Hero ── */}
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left — text */}
          <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-6">
              <Star className="w-4 h-4" />
              Your personal travel planner · Seattle & beyond
            </div>
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-tight mb-6">
              Plan your next<br />
              <span className="bg-gradient-to-r from-primary via-accent to-[#7BC9B3] bg-clip-text text-transparent">
                Pacific Northwest
              </span><br />
              adventure
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed mb-8">
              From weekend hikes to epic road trips — plan, track, and remember every adventure in one beautiful app.
            </p>
            <Link to="/login"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]"
            >
              Start Planning Free <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="text-sm text-muted-foreground mt-4">Free forever · No credit card needed</p>
          </motion.div>

          {/* Right — vibrant photo mosaic */}
          <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.15 }}
            className="grid grid-cols-2 gap-3 h-[480px]"
          >
            {/* Tall left photo */}
            <div className="relative rounded-3xl overflow-hidden shadow-xl row-span-2">
              <img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=900&fit=crop"
                alt="Emerald mountain lake" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
              <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded-xl px-3 py-1.5 text-white text-xs font-semibold">
                🏔️ Cascades
              </div>
            </div>
            {/* Top right */}
            <div className="relative rounded-3xl overflow-hidden shadow-xl">
              <img src="https://images.unsplash.com/photo-1565118531796-763e5082d113?w=600&h=400&fit=crop"
                alt="Snoqualmie Falls" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
              <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm rounded-xl px-3 py-1.5 text-white text-xs font-semibold">
                💧 Snoqualmie
              </div>
            </div>
            {/* Bottom right */}
            <div className="relative rounded-3xl overflow-hidden shadow-xl">
              <img src="/images/sanjuan.webp"
                alt="San Juan Islands" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
              <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm rounded-xl px-3 py-1.5 text-white text-xs font-semibold">
                ⛵ San Juans
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Explore Washington ── */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="flex items-end justify-between mb-8"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-1">Trending This Weekend</p>
            <h2 className="text-3xl font-bold">Explore Washington State</h2>
            <p className="text-muted-foreground mt-1">Day trips, overnight escapes, and hidden gems near Seattle</p>
          </div>
        </motion.div>

        {/* Horizontal scroll of destination cards */}
        <div className="flex gap-5 overflow-x-auto pb-4 -mx-6 px-6 scrollbar-hide snap-x snap-mandatory">
          {destinations.map((d, i) => (
            <motion.div key={d.name}
              initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="flex-shrink-0 w-72 snap-start"
            >
              <div className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-lg transition-all group cursor-pointer">
                <div className="relative h-48 overflow-hidden">
                  <img src={d.image} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 backdrop-blur-sm text-white text-xs font-medium">
                    <Clock className="w-3 h-3" />{d.tag}
                  </div>
                  <div className="absolute bottom-3 left-4">
                    <h3 className="text-white font-bold text-lg drop-shadow">{d.name}</h3>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">{d.desc}</p>
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3" />{d.distance} from Seattle
                    </span>
                    <Link to="/login" className="text-xs text-primary font-semibold flex items-center gap-0.5 hover:underline">
                      Plan this <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Sample Itinerary ── */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="mb-8"
          >
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-1">Sample Itinerary</p>
            <h2 className="text-3xl font-bold">Seattle Weekend Escape</h2>
            <p className="text-muted-foreground mt-1">Friday to Sunday · Perfect for first-timers and regulars alike</p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            {seattleItinerary.map((day, i) => (
              <button key={i} onClick={() => setActiveDay(i)}
                className={`flex items-center gap-3 p-4 rounded-2xl text-left transition-all border-2 ${
                  activeDay === i ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
                }`}
              >
                <span className="text-2xl">{day.emoji}</span>
                <div>
                  <p className={`font-bold text-sm ${activeDay === i ? 'text-primary' : ''}`}>{day.day}</p>
                  <p className="text-xs text-muted-foreground">{day.activities.length} activities</p>
                </div>
              </button>
            ))}
          </div>

          <motion.div key={activeDay} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-background to-[#F0FAF6] rounded-3xl p-6 border border-border/50"
          >
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <span>{seattleItinerary[activeDay].emoji}</span>
              {seattleItinerary[activeDay].day}
            </h3>
            <div className="space-y-3">
              {seattleItinerary[activeDay].activities.map((a, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-primary font-bold text-xs">{i + 1}</span>
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-border/50">
              <Link to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all"
              >
                Save this itinerary to my trips <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Things to Do ── */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="mb-8"
        >
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-1">Ideas for Your List</p>
          <h2 className="text-3xl font-bold">Things to Do in the PNW</h2>
          <p className="text-muted-foreground mt-1">Save any of these to your wishlist in one click</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {thingsToDo.map((item, i) => (
            <motion.div key={item.title}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.04 }}
              className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-3xl">{item.emoji}</span>
                <span className="text-xs font-medium px-2 py-1 rounded-full bg-primary/10 text-primary">{item.type}</span>
              </div>
              <h3 className="font-bold text-sm mb-1">{item.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mb-3">{item.desc}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />{item.time}
                </span>
                <Link to="/login" className="text-xs text-primary font-semibold hover:underline flex items-center gap-0.5">
                  Add to list <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── App Features ── */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="text-center mb-10"
          >
            <h2 className="text-3xl font-bold mb-2">Everything in one place</h2>
            <p className="text-muted-foreground">From dream to memory — every step covered.</p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {features.map((f, i) => (
              <motion.div key={f.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                className="bg-[#F7F8FA] rounded-2xl p-5"
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-3 shadow-sm`}>
                  <f.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-sm mb-1">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="relative overflow-hidden rounded-3xl shadow-xl"
        >
          <img src="https://images.unsplash.com/photo-1540206395-68808572332f?w=1400&h=500&fit=crop"
            alt="North Cascades" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
          <div className="relative z-10 px-10 py-14 text-white max-w-xl">
            <div className="text-4xl mb-4">🌲</div>
            <h2 className="text-3xl font-bold mb-3">Your next adventure is waiting</h2>
            <p className="text-white/80 mb-6">Start planning for free. No credit card needed.</p>
            <Link to="/login"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white text-foreground font-bold shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]"
            >
              Start Planning <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌲</span>
            <span className="font-bold">PlanItDamnIt</span>
          </div>
          <p className="text-sm text-muted-foreground">Built for Pacific Northwest adventurers.</p>
        </div>
      </footer>
    </div>
  );
}
