'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguage } from '@/components/LanguageProvider';

export function LanguageSwitcher({ className }: { className?: string }) {
  const shouldReduceMotion = useReducedMotion();
  const { lang, setLanguage, options, labels } = useLanguage();

  return (
    <motion.div
      whileHover={shouldReduceMotion ? undefined : { y: -1 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
      className={className}
    >
      <Select
        value={lang}
        onValueChange={(value) => setLanguage(value as typeof lang)}
      >
        <SelectTrigger className="h-9 min-w-32 border-primary/25 bg-background/80 text-xs sm:text-sm">
          <SelectValue placeholder="Language" />
        </SelectTrigger>
        <SelectContent>
          {options.map((code) => (
            <SelectItem key={code} value={code}>
              {labels[code]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </motion.div>
  );
}
