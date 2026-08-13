import React from 'react';

const STATUS_CLASS: Record<string, string> = {
  'Draft': 'badge-draft',
  'Submitted': 'badge-submitted',
  'Under Review': 'badge-under-review',
  'Escalated': 'badge-escalated',
  'Closed': 'badge-closed',
};

const CLASS_CLASS: Record<string, string> = {
  'Unclassified': 'class-unclassified',
  'CUI': 'class-cui',
  'Secret': 'class-secret',
  'Top Secret': 'class-topsecret',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${STATUS_CLASS[status] ?? 'badge-draft'}`}>
      {status}
    </span>
  );
}

export function ClassBadge({ classification }: { classification: string }) {
  return (
    <span className={`badge ${CLASS_CLASS[classification] ?? ''}`}>
      {classification}
    </span>
  );
}
