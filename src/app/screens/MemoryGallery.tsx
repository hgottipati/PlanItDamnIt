import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, X, Calendar, MapPin } from 'lucide-react';
import { useState } from 'react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

interface Photo {
  id: number;
  title: string;
  day: string;
  caption: string;
  linkedTrip: string;
  imageUrl: string;
}

export function MemoryGallery() {
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  const photos: Photo[] = [
    {
      id: 1,
      title: 'Summit Sunrise',
      day: 'Day 2',
      caption: 'Reached the peak just as the sun broke through the clouds. Absolutely breathtaking!',
      linkedTrip: 'Mount Adams Climb',
      imageUrl: 'https://images.unsplash.com/photo-1686485229340-9b25a8fd7344?w=800&h=800&fit=crop',
    },
    {
      id: 2,
      title: 'Base Camp',
      day: 'Day 1',
      caption: 'Setting up for the night. The stars were incredible.',
      linkedTrip: 'Mount Adams Climb',
      imageUrl: 'https://images.unsplash.com/photo-1632163358591-5ba3c9f4317d?w=800&h=800&fit=crop',
    },
    {
      id: 3,
      title: 'Beach Sunset',
      day: 'Day 3',
      caption: 'Perfect end to a perfect day on the beach.',
      linkedTrip: 'Beach Getaway',
      imageUrl: 'https://images.unsplash.com/photo-1631535152690-ba1a85229136?w=800&h=800&fit=crop',
    },
    {
      id: 4,
      title: 'Morning Coffee',
      day: 'Day 1',
      caption: 'Nothing beats coffee with this view.',
      linkedTrip: 'Camping Trip',
      imageUrl: 'https://images.unsplash.com/photo-1710959305865-d47671c69f11?w=800&h=800&fit=crop',
    },
    {
      id: 5,
      title: 'Trail Views',
      day: 'Day 2',
      caption: 'The hike was challenging but worth every step.',
      linkedTrip: 'Mount Adams Climb',
      imageUrl: 'https://images.unsplash.com/photo-1595248571539-802dabea26f8?w=800&h=800&fit=crop',
    },
    {
      id: 6,
      title: 'Island Paradise',
      day: 'Day 5',
      caption: 'Found this hidden beach on the island.',
      linkedTrip: 'Island Hopping',
      imageUrl: 'https://images.unsplash.com/photo-1639222188528-3498adec4f40?w=800&h=800&fit=crop',
    },
    {
      id: 7,
      title: 'Mountain Lake',
      day: 'Day 3',
      caption: 'Crystal clear alpine lake on the descent.',
      linkedTrip: 'Mountain Hike',
      imageUrl: 'https://images.unsplash.com/photo-1542684710-d9ce791b2724?w=800&h=800&fit=crop',
    },
    {
      id: 8,
      title: 'Desert Camp',
      day: 'Day 1',
      caption: 'Camping under the desert stars.',
      linkedTrip: 'Desert Explorer',
      imageUrl: 'https://images.unsplash.com/photo-1681400739651-db98efd447c5?w=800&h=800&fit=crop',
    },
    {
      id: 9,
      title: 'Ocean Waves',
      day: 'Day 4',
      caption: 'The sound of waves is therapy.',
      linkedTrip: 'Beach Getaway',
      imageUrl: 'https://images.unsplash.com/photo-1714412192114-61dca8f15f68?w=800&h=800&fit=crop',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-border"
      >
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button className="p-2 hover:bg-muted/50 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl">Memories</h1>
          <div className="w-9"></div>
        </div>
      </motion.header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-10"
        >
          <div className="flex items-start gap-4 mb-3">
            <div className="text-5xl">📸</div>
            <div>
              <h2 className="text-4xl font-bold mb-2">Your Adventures</h2>
              <p className="text-lg text-muted-foreground">
                {photos.length} memories captured • Relive the moments
              </p>
            </div>
          </div>
        </motion.div>

        {/* Photo Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
          {photos.map((photo, index) => (
            <motion.div
              key={photo.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.1 + index * 0.04 }}
              whileHover={{ y: -6 }}
              onClick={() => setSelectedPhoto(photo)}
              className="relative aspect-square rounded-3xl overflow-hidden cursor-pointer group shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.15)] transition-all"
            >
              <ImageWithFallback
                src={photo.imageUrl}
                alt={photo.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="absolute bottom-0 left-0 right-0 p-5 text-white transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                <p className="font-bold text-base mb-1 drop-shadow-lg">{photo.title}</p>
                <p className="text-sm text-white/90">{photo.day} • {photo.linkedTrip}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Photo Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            >
              <button
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="aspect-video relative">
                <ImageWithFallback
                  src={selectedPhoto.imageUrl}
                  alt={selectedPhoto.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-8">
                <h3 className="text-3xl font-bold mb-4">{selectedPhoto.title}</h3>
                <div className="flex items-center gap-6 mb-5">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium">{selectedPhoto.day}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
                    <MapPin className="w-4 h-4 text-secondary" />
                    <span className="text-sm font-medium">{selectedPhoto.linkedTrip}</span>
                  </div>
                </div>
                <p className="text-base leading-relaxed text-foreground/80">{selectedPhoto.caption}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
