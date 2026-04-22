import { Home, Calendar, Lightbulb, Camera } from 'lucide-react';
import { motion } from 'motion/react';
import { Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthProvider';
import { HomeDashboard } from './screens/HomeDashboard';
import { TripDetailPage } from './screens/TripDetailPage';
import { PlanningTaskBoard } from './screens/PlanningTaskBoard';
import { IdeasWishlist } from './screens/IdeasWishlist';
import { MemoryGallery } from './screens/MemoryGallery';
import { LoginPage } from './screens/LoginPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="text-5xl mb-4">🌲</div>
          <p className="text-muted-foreground">Loading...</p>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

const navItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/ideas', icon: Lightbulb, label: 'Ideas' },
  { to: '/memories', icon: Camera, label: 'Memories' },
];

function AppLayout() {
  const location = useLocation();
  const hideNav = location.pathname.startsWith('/trips/') || location.pathname.startsWith('/planning/');

  return (
    <div className="relative min-h-screen pb-20">
      <Routes>
        <Route path="/" element={<HomeDashboard />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/planning/:tripId" element={<PlanningTaskBoard />} />
        <Route path="/ideas" element={<IdeasWishlist />} />
        <Route path="/memories" element={<MemoryGallery />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!hideNav && (
        <motion.nav
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="fixed bottom-0 left-0 right-0 z-50 bg-white/98 backdrop-blur-2xl border-t border-border/50 shadow-[0_-2px_12px_rgba(0,0,0,0.06)]"
        >
          <div className="max-w-2xl mx-auto px-3 py-2">
            <div className="flex items-center justify-around">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className="flex flex-col items-center gap-1.5 px-4 py-2.5 rounded-2xl transition-all"
                >
                  {({ isActive }) => (
                    <motion.div whileTap={{ scale: 0.95 }} className="flex flex-col items-center gap-1.5">
                      <div
                        className={`p-2.5 rounded-2xl transition-all ${
                          isActive
                            ? 'bg-gradient-to-br from-primary/15 via-accent/15 to-secondary/15 shadow-sm'
                            : 'bg-transparent'
                        }`}
                      >
                        <item.icon
                          className={`w-5 h-5 ${
                            isActive ? 'text-primary stroke-[2.5]' : 'text-muted-foreground'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-xs ${
                          isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground'
                        }`}
                      >
                        {item.label}
                      </span>
                    </motion.div>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        </motion.nav>
      )}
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

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
