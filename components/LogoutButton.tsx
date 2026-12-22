'use client';

import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';

export function LogoutButton() {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <Button
      variant="outline"
      onClick={async () => {
        try {
          await authClient.signOut();
        } catch {}
        router.replace('/doctor/login');
      }}
    >
      {t('doctor.logout')}
    </Button>
  );
}
