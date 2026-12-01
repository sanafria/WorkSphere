import { commonMore, MoreScreen } from '@/src/components/MoreScreen';

export default function StudentMore() {
  return (
    <MoreScreen items={[
      { icon: 'person-circle-outline', title: 'My profile', subtitle: 'Academic, personal & family details', href: '/profile' },
      { icon: 'medkit-outline', title: 'Medical concessions', subtitle: 'Apply & track attendance concessions', href: '/concessions' },
      { icon: 'people-outline', title: 'Mentorship', subtitle: 'Mentoring records & sign-offs', href: '/mentorship' },
      { icon: 'layers-outline', title: 'Electives', subtitle: 'Choose program & open electives', href: '/electives' },
      ...commonMore,
    ]} />
  );
}
