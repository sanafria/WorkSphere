import { commonMore, MoreScreen } from '@/src/components/MoreScreen';

export default function AdminMore() {
  return (
    <MoreScreen items={[
      { icon: 'document-text-outline', title: 'Reports', subtitle: 'Export PDFs', href: '/reports' },
      { icon: 'school-outline', title: 'Students', subtitle: 'All enrolled students', href: '/admin-students' },
      { icon: 'person-outline', title: 'Faculty', href: '/faculty-list' },
      { icon: 'book-outline', title: 'Subjects', subtitle: 'Course configuration', href: '/subjects' },
      { icon: 'analytics-outline', title: 'Eligibility & monitoring', href: '/academic' },
      { icon: 'medkit-outline', title: 'Concession review', href: '/concession-review' },
      { icon: 'people-circle-outline', title: 'Mentor allocation', href: '/mentor-allocations' },
      { icon: 'calendar-outline', title: 'Timetable', href: '/dept-timetable' },
      { icon: 'checkbox-outline', title: 'Tasks', href: '/tasks' },
      { icon: 'chatbubbles-outline', title: 'Minutes of meetings', href: '/meetings' },
      { icon: 'ribbon-outline', title: 'Graduated students', href: '/graduated' },
      { icon: 'cloud-upload-outline', title: 'Import history', href: '/imports' },
      { icon: 'shield-checkmark-outline', title: 'Audit trail', href: '/audit' },
      { icon: 'settings-outline', title: 'Academic config', href: '/config' },
      ...commonMore,
    ]} />
  );
}
