import React from 'react';
import { router } from 'expo-router';
import { useAuth } from '@/src/auth';
import { ListScreen } from '@/src/components/ListScreen';

export default function Faculty() {
  const { user } = useAuth();
  const admin = user?.role === 'admin';
  return (
    <ListScreen
      title="Faculty" testID="faculty-list-screen" path={admin ? '/admin/faculty' : '/hod/faculty'}
      search={(f) => `${f.name} ${f.faculty_id} ${f.email}`}
      filters={[{ key: 'all', label: 'All', test: () => true }, { key: 'active', label: 'Active', test: (f) => f.status === 'Active' }, { key: 'inactive', label: 'Inactive', test: (f) => f.status !== 'Active' }]}
      keyOf={(f) => f.faculty_id}
      map={(f) => ({
        title: f.name, subtitle: `${f.designation} · ${f.faculty_id}`, badge: f.status,
        meta: [f.qualification, f.experience_years != null && `${f.experience_years} yrs exp`, f.allocated_subjects_count != null && `${f.allocated_subjects_count} subjects`, f.mentees_count != null && `${f.mentees_count} mentees`, f.mentee_capacity != null && `capacity ${f.mentee_capacity}`, f.email, f.phone].filter(Boolean).join(' · '),
        onPress: admin ? undefined : () => router.push(`/faculty-detail/${f.faculty_id}`),
      })}
      emptyText="No faculty found."
    />
  );
}
