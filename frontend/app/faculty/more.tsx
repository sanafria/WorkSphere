import { commonMore, MoreScreen } from '@/src/components/MoreScreen';

export default function FacultyMore() {
  return (
    <MoreScreen items={[
      { icon: 'calendar-outline', title: 'My timetable', href: '/timetable' },
      { icon: 'warning-outline', title: 'At-risk students', subtitle: 'Shortage & detention watch', href: '/at-risk' },
      { icon: 'medkit-outline', title: 'Concession updates', subtitle: 'Apply approved concessions', href: '/concession-updates' },
      { icon: 'checkbox-outline', title: 'Tasks', href: '/tasks' },
      { icon: 'chatbubbles-outline', title: 'Meetings', href: '/meetings' },
      { icon: 'folder-outline', title: 'My documents', subtitle: 'Upload from camera or files', href: '/documents' },
      { icon: 'document-text-outline', title: 'Reports', subtitle: 'Attendance, CIE & eligibility PDFs', href: '/reports' },
      { icon: 'library-outline', title: 'Governance', subtitle: 'BOS · BOE · PBSA', href: '/governance' },
      { icon: 'document-attach-outline', title: 'MoUs', subtitle: 'Industry partnerships', href: '/mous' },
      ...commonMore,
    ]} />
  );
}
