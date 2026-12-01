import { commonMore, MoreScreen } from '@/src/components/MoreScreen';

export default function HodMore() {
  return (
    <MoreScreen items={[
      { icon: 'document-text-outline', title: 'Reports', subtitle: 'Attendance, CIE & eligibility PDFs', href: '/reports' },
      { icon: 'analytics-outline', title: 'Academic monitoring', subtitle: 'Eligibility, attendance, CIE, risk', href: '/academic' },
      { icon: 'person-outline', title: 'Faculty', subtitle: 'Profiles, subjects & workload', href: '/faculty-list' },
      { icon: 'git-branch-outline', title: 'Subject allocation', href: '/subject-allocations' },
      { icon: 'people-circle-outline', title: 'Mentor allocation', href: '/mentor-allocations' },
      { icon: 'calendar-outline', title: 'Department timetable', href: '/dept-timetable' },
      { icon: 'wallet-outline', title: 'Budget', subtitle: 'Allocation & expenses', href: '/budget' },
      { icon: 'library-outline', title: 'Governance', subtitle: 'BOS · BOE · PBSA', href: '/governance' },
      { icon: 'document-attach-outline', title: 'MoUs', href: '/mous' },
      { icon: 'speedometer-outline', title: 'Faculty workload', subtitle: 'Contact hours vs norms', href: '/workload' },
      { icon: 'checkbox-outline', title: 'Tasks', subtitle: 'Assign & track', href: '/tasks' },
      { icon: 'chatbubbles-outline', title: 'Meetings', href: '/meetings' },
      ...commonMore,
    ]} />
  );
}
