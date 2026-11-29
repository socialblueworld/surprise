import { HeartOff } from 'lucide-react';
import { motion } from 'motion/react';

export function UnavailableSurprise() {
  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6 text-center"
      style={{
        background:
          'radial-gradient(circle at 30% 20%, #3a142a 0%, #1d0916 55%, #0e040b 100%)',
        color: '#fff5f8',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-md w-full rounded-3xl p-8 sm:p-10 border border-pink-200/20 bg-black/30 backdrop-blur-md shadow-2xl"
      >
        <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-rose-500/15 border border-rose-300/25 flex items-center justify-center">
          <HeartOff className="w-7 h-7 text-rose-300" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold mb-3 text-balance">
          This Surprise Is Currently Unavailable
        </h1>
        <p className="text-sm sm:text-base text-rose-100/80 leading-relaxed">
          The link you opened may have expired, been paused by its creator, or does not exist yet.
        </p>
      </motion.div>
    </div>
  );
}
