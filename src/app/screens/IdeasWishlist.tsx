import { motion } from 'motion/react';
import { ArrowLeft, Plus, Sparkles, ChevronRight } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

export function IdeasWishlist() {
  const ideas = [
    {
      id: 1,
      title: 'Aruba Beach Resort',
      tag: 'Luxury',
      status: 'Idea',
      image: 'https://images.unsplash.com/photo-1639222188528-3498adec4f40?w=600&h=400&fit=crop',
      color: 'from-secondary to-[#88C8E8]',
    },
    {
      id: 2,
      title: 'Westport Surf Trip',
      tag: 'Beginner',
      status: 'Planned',
      image: 'https://images.unsplash.com/photo-1631535152690-ba1a85229136?w=600&h=400&fit=crop',
      color: 'from-accent to-primary',
    },
    {
      id: 3,
      title: 'Iceland Northern Lights',
      tag: 'Adventure',
      status: 'Future',
      image: 'https://images.unsplash.com/photo-1686485229340-9b25a8fd7344?w=600&h=400&fit=crop',
      color: 'from-primary to-accent',
    },
    {
      id: 4,
      title: 'Japan Cherry Blossom',
      tag: 'Luxury',
      status: 'Idea',
      image: 'https://images.unsplash.com/photo-1542684710-d9ce791b2724?w=600&h=400&fit=crop',
      color: 'from-secondary to-[#7BC9B3]',
    },
    {
      id: 5,
      title: 'Colorado Ski Week',
      tag: 'Adventure',
      status: 'Planned',
      image: 'https://images.unsplash.com/photo-1500937014340-8e738b8a78cd?w=600&h=400&fit=crop',
      color: 'from-accent to-secondary',
    },
    {
      id: 6,
      title: 'Greek Island Hopping',
      tag: 'Relaxation',
      status: 'Future',
      image: 'https://images.unsplash.com/photo-1768639400843-d604ccce9c3e?w=600&h=400&fit=crop',
      color: 'from-primary to-secondary',
    },
  ];

  const statusColors = {
    Idea: 'bg-muted text-foreground',
    Planned: 'bg-primary text-primary-foreground',
    Future: 'bg-secondary text-secondary-foreground',
  };

  const tagColors = {
    Luxury: 'bg-gradient-to-r from-secondary to-[#88C8E8]',
    Beginner: 'bg-gradient-to-r from-accent to-primary',
    Adventure: 'bg-gradient-to-r from-primary to-accent',
    Relaxation: 'bg-gradient-to-r from-accent to-secondary',
  };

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
          <h1 className="text-xl">Ideas & Wishlist</h1>
          <div className="w-9"></div>
        </div>
      </motion.header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-10"
        >
          <div className="flex items-start gap-4 mb-3">
            <div className="text-5xl">✨</div>
            <div>
              <h2 className="text-4xl font-bold mb-2">Dream Big</h2>
              <p className="text-lg text-muted-foreground">
                Save your bucket list destinations & future adventures
              </p>
            </div>
          </div>
        </motion.div>

        {/* Ideas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {ideas.map((idea, index) => (
            <motion.div
              key={idea.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + index * 0.06 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              className="bg-white rounded-3xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.14)] transition-all cursor-pointer group"
            >
              <div className="relative h-64 overflow-hidden">
                <ImageWithFallback
                  src={idea.image}
                  alt={idea.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                <div className="absolute top-4 right-4">
                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold shadow-lg ${statusColors[idea.status as keyof typeof statusColors]}`}>
                    {idea.status}
                  </span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <div className={`inline-block px-3 py-1 rounded-full text-white text-xs font-bold mb-3 ${tagColors[idea.tag as keyof typeof tagColors]} shadow-md`}>
                    {idea.tag}
                  </div>
                  <h3 className="text-2xl text-white font-bold drop-shadow-lg">{idea.title}</h3>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Click to add details</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Add Idea Button */}
        <motion.button
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full max-w-2xl mx-auto block p-8 rounded-3xl border-2 border-dashed border-border hover:border-primary hover:bg-gradient-to-br hover:from-primary/5 hover:to-secondary/5 transition-all flex items-center justify-center gap-3 text-muted-foreground hover:text-primary group"
        >
          <div className="w-12 h-12 rounded-2xl bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
            <Plus className="w-6 h-6" />
          </div>
          <div className="text-left">
            <div className="font-bold text-lg">Add New Destination</div>
            <div className="text-sm opacity-70">What's your next dream trip?</div>
          </div>
        </motion.button>
      </div>
    </div>
  );
}
