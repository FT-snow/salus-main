'use client';

import { UrgencyTag } from '@/components/UrgencyTag';
import { useLanguage } from '@/components/LanguageProvider';
import { categoryLabel, languageLabel, type Triage } from '@/lib/triage';

export function TriageDetails({ triage }: { triage: Triage }) {
  const { t } = useLanguage();
  return (
    <dl className="grid gap-4">
      <div>
        <dt className="text-sm text-muted-foreground">
          {t('patient.labelSymptoms')}
        </dt>
        <dd
          className="whitespace-pre-wrap text-lg [overflow-wrap:anywhere]"
          lang={triage.language}
        >
          {triage.symptoms}
        </dd>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <div>
          <dt className="text-sm text-muted-foreground">
            {t('patient.labelUrgency')}
          </dt>
          <dd>
            <UrgencyTag urgency={triage.urgency} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">
            {t('patient.labelCategory')}
          </dt>
          <dd className="font-semibold">{categoryLabel(t, triage.category)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">
            {t('patient.labelLanguage')}
          </dt>
          <dd className="font-semibold">{languageLabel(triage.language)}</dd>
        </div>
      </div>
    </dl>
  );
}
