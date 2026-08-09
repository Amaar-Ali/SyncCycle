import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2 } from 'lucide-react';

interface GifPickerProps {
  onSelectGif: (gifUrl: string) => void;
  onClose: () => void;
}

interface GifResult {
  id: string;
  url: string;
  title: string;
  preview: string;
}

const GifPicker: React.FC<GifPickerProps> = ({ onSelectGif, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [gifs, setGifs] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);

  // Trending GIFs categories
  const trendingCategories = [
    { emoji: '😂', name: 'Funny', query: 'funny' },
    { emoji: '❤️', name: 'Love', query: 'love heart' },
    { emoji: '🎉', name: 'Party', query: 'party celebration' },
    { emoji: '👍', name: 'Thumbs Up', query: 'thumbs up' },
    { emoji: '😊', name: 'Happy', query: 'happy smile' },
    { emoji: '🔥', name: 'Fire', query: 'fire lit' },
    { emoji: '💪', name: 'Strong', query: 'strong power' },
    { emoji: '🙏', name: 'Thanks', query: 'thank you' },
  ];

  // Mock GIF data (in production, you'd use Tenor or Giphy API)
  const mockGifs: GifResult[] = [
    {
      id: '1',
      url: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif',
      title: 'Happy Dance',
      preview: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/200.gif'
    },
    {
      id: '2',
      url: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif',
      title: 'Thumbs Up',
      preview: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/200.gif'
    },
    {
      id: '3',
      url: 'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif',
      title: 'Celebration',
      preview: 'https://media.giphy.com/media/g9582DNuQppxC/200.gif'
    },
    {
      id: '4',
      url: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
      title: 'Love',
      preview: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200.gif'
    },
    {
      id: '5',
      url: 'https://media.giphy.com/media/3o7absbD7PbTFQa0c8/giphy.gif',
      title: 'Fire',
      preview: 'https://media.giphy.com/media/3o7absbD7PbTFQa0c8/200.gif'
    },
    {
      id: '6',
      url: 'https://media.giphy.com/media/26tPplGWjN0xLybiU/giphy.gif',
      title: 'Funny',
      preview: 'https://media.giphy.com/media/26tPplGWjN0xLybiU/200.gif'
    },
  ];

  useEffect(() => {
    // Load trending GIFs on mount
    setGifs(mockGifs);
  }, []);

  const searchGifs = async (query: string) => {
    if (!query.trim()) {
      setGifs(mockGifs);
      return;
    }

    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      // Filter mock gifs based on query
      const filtered = mockGifs.filter(gif => 
        gif.title.toLowerCase().includes(query.toLowerCase())
      );
      setGifs(filtered.length > 0 ? filtered : mockGifs);
      setLoading(false);
    }, 500);
  };

  const handleCategoryClick = (query: string) => {
    setSearchQuery(query);
    searchGifs(query);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="absolute bottom-full left-0 right-0 mb-2 bg-card rounded-2xl shadow-2xl border overflow-hidden"
      style={{ height: '400px' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-primary p-3">
        <h3 className="font-semibold text-primary-foreground">Choose a GIF</h3>
        <button onClick={onClose} className="text-primary-foreground/80 hover:text-primary-foreground">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              searchGifs(e.target.value);
            }}
            placeholder="Search GIFs..."
            className="w-full pl-10 pr-4 py-2 bg-muted rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="px-3 py-2 border-b overflow-x-auto">
        <div className="flex gap-2">
          {trendingCategories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => handleCategoryClick(cat.query)}
              className="flex-shrink-0 px-3 py-1.5 bg-muted hover:bg-surface-strong rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <span>{cat.emoji}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* GIF Grid */}
      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-pink-500 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                onClick={() => {
                  onSelectGif(gif.url);
                  onClose();
                }}
                className="aspect-square overflow-hidden rounded-lg transition-all hover:ring-2 hover:ring-primary active:scale-95 ring-offset-0"
              >
                <img
                  src={gif.preview}
                  alt={gif.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default GifPicker;

