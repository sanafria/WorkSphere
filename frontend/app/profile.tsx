import React from 'react';
import { useApi } from '@/src/api';
import { useStudentOverview } from '@/src/hooks';
import { useAuth } from '@/src/auth';
import { Badge, Body, Card, H, Muted, Screen, Section, StateView } from '@/src/components/ui';

export default function Profile() {
  const { user } = useAuth();
  const o = useStudentOverview();
  const d = useApi<any>('/student/mentorship-details');
  const p = o.data?.profile; const k = o.data?.kpis; const m = d.data || {};
  const row = (label: string, v: any) => (v ? <Body key={label}><Muted>{label}  </Muted>{String(v)}</Body> : null);
  return (
    <Screen back title="My profile" subtitle={user?.identifier} refreshing={o.isRefetching} onRefresh={() => { o.refetch(); d.refetch(); }} testID="profile-screen">
      <StateView loading={o.isLoading} error={o.error} onRetry={o.refetch} />
      {p && (
        <>
          <Card testID="profile-academic-card">
            <H>{p.name}</H>
            <Muted>{p.usn} · {p.department}</Muted>
            <Badge label={`Semester ${p.semester} · Section ${p.section}`} tone="brand" />
            {row('Email', p.email || user?.email)}
            {row('Phone', p.phone)}
            {row('Academic year', p.academic_year)}
            {row('CGPA / SGPA', k ? `${k.cgpa} / ${k.sgpa}` : null)}
            {row('Mentor', p.mentor_name)}
          </Card>
          <Section title="Personal & family" />
          <Card testID="profile-personal-card">
            {row('Date of birth', m.dob || p.dob)}
            {row('Blood group', m.blood_group)}
            {row('Contact numbers', m.contact_numbers)}
            {row('Address', m.permanent_address || m.address)}
            {row('Father', [m.father_name, m.father_occupation, m.father_contact].filter(Boolean).join(' · '))}
            {row('Mother', [m.mother_name, m.mother_occupation, m.mother_contact].filter(Boolean).join(' · '))}
            {row('Hostel / stay', m.residence_type || m.accommodation)}
            {!d.isLoading && !Object.keys(m).length && <Muted>No personal details on record yet.</Muted>}
          </Card>
        </>
      )}
    </Screen>
  );
}
