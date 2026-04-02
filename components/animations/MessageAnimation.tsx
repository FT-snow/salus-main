'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface MessageAnimationProps {
  children: React.ReactNode;
  id: string;
  isOwn: boolean;
}

export function MessageAnimation({ children, id, isOwn }: MessageAnimationProps) {
  return (
    <AnimatePresence mode="popLayout">
      <motion.div
        key={id}
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 30,
          mass: 0.5,
        }}
        layout
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
