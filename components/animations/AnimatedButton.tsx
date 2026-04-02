'use client';

import { motion } from 'framer-motion';
import type { ComponentPropsWithoutRef } from 'react';

interface AnimatedButtonProps extends ComponentPropsWithoutRef<typeof motion.button> {
  children: React.ReactNode;
  disabled?: boolean;
}

export function AnimatedButton({
  children,
  disabled = false,
  className,
  ...props
}: AnimatedButtonProps) {
  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: 1.05 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      className={className}
      disabled={disabled}
      {...props}
    >
      {children}
    </motion.button>
  );
}
