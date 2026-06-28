import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Book, CheckCircle, Compass, Trash2, X, Star, Calendar } from 'lucide-react';

export default function WishJournal({
  wishes = [],
  onClose,
  onLocateStar,
  onFulfillWish,
  onDeleteWish
}) {
  const [filter, setFilter] = useState('all'); // 'all', 'active', 'completed'

  // Statistics
  const totalCount = wishes.length;
  const activeCount = wishes.filter((w) => !w.completed).length;
  const completedCount = wishes.filter((w) => w.completed).length;

  // Filtered list
  const filteredWishes = wishes.filter((wish) => {
    if (filter === 'active') return !wish.completed;
    if (filter === 'completed') return wish.completed;
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-space-black/60 backdrop-blur-md p-4"
    >
      {/* Journal Modal Panel */}
      <motion.div
        initial={{ scale: 0.9, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 30, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-2xl h-[85vh] flex flex-col bg-space-dark/80 border border-neon-purple/35 rounded-3xl overflow-hidden shadow-[0_0_40px_rgba(139,92,246,0.15)] backdrop-blur-xl"
      >
        {/* Glow effect at top */}
        <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-neon-pink to-transparent opacity-80" />

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-space-gray/50">
          <div className="flex items-center gap-3">
            <Book className="w-6 h-6 text-neon-pink" />
            <h2 className="text-xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-white via-neon-pink to-neon-purple">
              WISH JOURNAL
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-space-gray/50 text-slate-400 hover:text-white rounded-full transition-colors duration-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Stats Panel */}
        <div className="grid grid-cols-3 gap-3 px-6 py-4 bg-space-black/40 border-b border-space-gray/30 text-center">
          <div>
            <div className="text-2xl font-bold text-white tracking-wide">{totalCount}</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Total Wishes</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-neon-pink tracking-wide">{activeCount}</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Active Stars</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-neon-purple tracking-wide">{completedCount}</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Fulfilled</div>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex justify-center gap-2 p-4 border-b border-space-gray/30 bg-space-dark/40">
          {['all', 'active', 'completed'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-5 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-full transition-all duration-300 ${
                filter === tab
                  ? 'bg-gradient-to-r from-neon-pink via-neon-purple to-indigo-600 text-white shadow-[0_0_12px_rgba(217,70,239,0.3)]'
                  : 'text-slate-400 hover:text-white hover:bg-space-gray/30'
              }`}
            >
              {tab === 'all' ? 'All Hopes' : tab === 'active' ? 'Orbiting Stars' : 'Fulfilled'}
            </button>
          ))}
        </div>

        {/* Wishes List (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredWishes.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center h-48 text-center"
              >
                <Star className="w-10 h-10 text-space-gray mb-3 animate-pulse" />
                <p className="text-slate-400 text-sm italic">
                  {filter === 'active'
                    ? 'No active wishes waiting. Drag some stars to the sky!'
                    : filter === 'completed'
                    ? 'No wishes fulfilled yet. Work patiently toward your dreams.'
                    : 'The journal is currently empty. Make your first wish!'}
                </p>
              </motion.div>
            ) : (
              filteredWishes.map((wish) => (
                <motion.div
                  key={wish.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`p-5 rounded-2xl border transition-all duration-300 ${
                    wish.completed
                      ? 'bg-neon-purple/5 border-neon-purple/20 shadow-[0_0_15px_rgba(139,92,246,0.05)]'
                      : 'bg-space-black/50 border-space-gray/50 hover:border-neon-pink/40 hover:bg-space-black/70'
                  }`}
                >
                  {/* Content Row */}
                  <div className="flex items-start gap-4">
                    {/* Star Icon Indicating Status */}
                    <div className="mt-1">
                      <Star
                        className={`w-5 h-5 ${
                          wish.completed ? 'text-neon-purple fill-neon-purple animate-pulse' : 'text-neon-pink fill-neon-pink/20'
                        }`}
                      />
                    </div>

                    {/* Text Area */}
                    <div className="flex-1">
                      <p className={`text-sm leading-relaxed tracking-wide text-slate-100 ${wish.completed ? 'line-through opacity-65' : ''}`}>
                        "{wish.text}"
                      </p>

                      {/* Dates and Meta info */}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 items-center text-[10px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          Launched: {new Date(wish.createdAt).toLocaleDateString()}
                        </span>
                        {wish.completed && (
                          <span className="flex items-center gap-1 text-neon-purple">
                            <CheckCircle className="w-3 h-3" />
                            Fulfilled: {new Date(wish.completedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex justify-end items-center gap-2 mt-4 pt-3 border-t border-space-gray/30">
                    {/* Locate Star in 3D Sky */}
                    {!wish.completed && (
                      <button
                        onClick={() => onLocateStar(wish)}
                        title="Locate star in space"
                        className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white bg-space-gray/40 hover:bg-space-gray/80 rounded-lg transition-all duration-200"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        Locate Star
                      </button>
                    )}

                    {/* Mark Completed */}
                    {!wish.completed && (
                      <button
                        onClick={() => onFulfillWish(wish.id)}
                        className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold text-white bg-gradient-to-r from-neon-pink to-neon-purple hover:brightness-110 rounded-lg shadow-[0_0_10px_rgba(217,70,239,0.15)] transition-all duration-200"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Fulfill Wish
                      </button>
                    )}

                    {/* Delete Permanently */}
                    <button
                      onClick={() => onDeleteWish(wish.id)}
                      title="Remove wish permanently"
                      className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-all duration-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-space-gray/30 bg-space-black/30 text-center text-[10px] text-slate-500 font-mono tracking-widest">
          YOUR DREAMS ARE ETERNAL AMONG THE STARS
        </div>
      </motion.div>
    </motion.div>
  );
}
