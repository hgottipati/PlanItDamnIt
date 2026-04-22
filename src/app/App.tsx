import { lazy, Suspense } from 'react';
import { Home, Calendar, Lightbulb, Camera, Map, User } from 'lucide-react';
import { motion } from 'motion/react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthProvider';
import { HomeDashboard } from './screens/HomeDashboard';
import { TripDetailPage } from './screens/TripDetailPage';
import { TripsListPage } from './screens/TripsListPage';
import { PlanningTaskBoard } from './screens/PlanningTaskBoard';
import { AllTasksPage } from './screens/AllTasksPage';
import { IdeasWishlist } from './screens/IdeasWishlist';
import { DiscoverPage } from './screens/DiscoverPage';
import { ProfilePage } from './screens/ProfilePage';
import { LoginPage } from './screens/LoginPage';
import { LandingPage } from './screens/LandingPage';
import { AuthCallback } from './screens/AuthCallback';
import { ShareTripPage } from './screens/ShareTripPage';

// Mapbox GL is ~2.3 MB and was dominating the main bundle. Keeping it behind
// React.lazy boundaries means the library, the style JSON, and the country-
// boundaries source only download when the user actually navigates to a map
// screen. Everything else in the app stays snappy.
const MapPage = lazy(() =>
  import('./screens/MapPage').then((m) => ({ default: m.MapPage })),
);
const MemoryGallery = lazy(() =>
  import('./screens/MemoryGallery').then((m) => ({ default: m.MemoryGallery })),
);

// Shared skeleton for the lazy-loaded screens. Deliberately quiet — we want
// the eye to land on the real content once it streams in, not on an animated
// placeholder.
function LazyScreenFallback({ emoji, label }: { emoji: string; label: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
      <div className="text-5xl mb-3 opacity-80">{emoji}</div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}


// Lazy-chunk prefetch. The map screens are behind React.lazy, so the first
// tap would otherwise pay the full ~1.8 MB Mapbox download. Starting the
// import on pointer-down fires the network request 100–300 ms before the
// user's finger lifts — enough time that many taps land with the chunk
// already in-flight or fully cached.
const prefetchMap = () => void import('./screens/MapPage');
const prefetchMemories = () => void import('./screens/MemoryGallery');

const navItems = [
  { to: '/', icon: Home, label: 'Home', hue: 'forest', emoji: '🌲', prefetch: undefined },
  { to: '/map', icon: Map, label: 'Map', hue: 'sky', emoji: '🗺️', prefetch: prefetchMap },
  { to: '/planning', icon: Calendar, label: 'Planning', hue: 'amber', emoji: '📋', prefetch: undefined },
  { to: '/ideas', icon: Lightbulb, label: 'Ideas', hue: 'campfire', emoji: '💡', prefetch: undefined },
  { to: '/memories', icon: Camera, label: 'Memories', hue: 'sunset', emoji: '📸', prefetch: prefetchMemories },
  { to: '/me', icon: User, label: 'Me', hue: 'dusk', emoji: '👤', prefetch: undefined },
] as const;

const hueStyles: Record<(typeof navItems)[number]['hue'], { bg: string; text: string; ring: string }> = {
  forest: { bg: 'bg-gradient-to-br from-[#2F8F6E]/18 to-[#7BC9B3]/18', text: 'text-[#2F8F6E]', ring: 'ring-[#2F8F6E]/20' },
  sky: { bg: 'bg-gradient-to-br from-[#5BA8D9]/18 to-[#88C8E8]/18', text: 'text-[#3F82B8]', ring: 'ring-[#5BA8D9]/20' },
  amber: { bg: 'bg-gradient-to-br from-[#F4A261]/22 to-[#E9B872]/22', text: 'text-[#D88138]', ring: 'ring-[#F4A261]/25' },
  campfire: { bg: 'bg-gradient-to-br from-[#D94F32]/18 to-[#E76F51]/18', text: 'text-[#C43C1F]', ring: 'ring-[#D94F32]/20' },
  sunset: { bg: 'bg-gradient-to-br from-[#E76F51]/18 to-[#F4A261]/18', text: 'text-[#C85A3D]', ring: 'ring-[#E76F51]/20' },
  dusk: { bg: 'bg-gradient-to-br from-[#8B7AB8]/18 to-[#B39DDB]/18', text: 'text-[#5F4B8B]', ring: 'ring-[#8B7AB8]/20' },
};

function AppLayout() {
  return (
    <div className="relative min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <Routes>
        <Route path="/" element={<HomeDashboard />} />
        <Route
          path="/map"
          element={
            <Suspense fallback={<LazyScreenFallback emoji="🗺️" label="Loading map…" />}>
              <MapPage />
            </Suspense>
          }
        />
        <Route path="/trips" element={<TripsListPage />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/planning" element={<AllTasksPage />} />
        <Route path="/planning/:tripId" element={<PlanningTaskBoard />} />
        <Route path="/ideas" element={<IdeasWishlist />} />
        <Route path="/ideas/discover" element={<DiscoverPage />} />
        <Route
          path="/memories"
          element={
            <Suspense fallback={<LazyScreenFallback emoji="📸" label="Loading memories…" />}>
              <MemoryGallery />
            </Suspense>
          }
        />
        <Route path="/me" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <motion.nav
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-2xl border-t border-border/50 shadow-[0_-4px_20px_rgba(26,46,42,0.08)] safe-bottom"
      >
        <div className="max-w-2xl mx-auto px-2 py-2 sm:px-3">
          <div className="flex items-center justify-around">
            {navItems.map((item) => {
              const hue = hueStyles[item.hue];
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onPointerDown={item.prefetch}
                  onFocus={item.prefetch}
                  className="flex flex-col items-center gap-1 px-2 py-2 rounded-2xl transition-all flex-1 max-w-[92px]"
                >
                  {({ isActive }) => (
                    <motion.div whileTap={{ scale: 0.92 }} className="flex flex-col items-center gap-1">
                      <div
                        className={`relative p-2.5 rounded-2xl transition-all ${
                          isActive ? `${hue.bg} ring-1 ${hue.ring} shadow-sm` : 'bg-transparent'
                        }`}
                      >
                        <item.icon
                          className={`w-5 h-5 transition-colors ${
                            isActive ? `${hue.text} stroke-[2.5]` : 'text-muted-foreground'
                          }`}
                        />
                        {isActive && (
                          <motion.span
                            layoutId="nav-dot"
                            className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${hue.text.replace('text-', 'bg-')}`}
                          />
                        )}
                      </div>
                      <span
                        className={`text-[11px] leading-none transition-colors ${
                          isActive ? `font-bold ${hue.text}` : 'font-medium text-muted-foreground'
                        }`}
                      >
                        {item.label}
                      </span>
                    </motion.div>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      </motion.nav>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <div className="text-5xl mb-4">🌲</div>
          <p className="text-muted-foreground">Loading...</p>
        </motion.div>
      </div>
    );
  }

  // Unauthenticated: show landing page at root, login at /login,
  // handle Supabase email-confirmation redirects at /auth/callback, and
  // allow anyone to view a trip that the owner has shared at /share/:id.
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/share/:id" element={<ShareTripPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Authenticated: full app. /share/:id is still reachable (owners can verify
  // their share link, friends can follow a link even when already signed in)
  // and /auth/callback handles a confirmation link opened on an active session.
  return (
    <Routes>
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/share/:id" element={<ShareTripPage />} />
      <Route path="/*" element={<AppLayout />} />
    </Routes>
  );
}
