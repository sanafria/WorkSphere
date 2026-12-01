import { commonMore, MoreScreen } from '@/src/components/MoreScreen';

export default function HodMore() {
  return (
    <MoreScreen items={[
      { icon: 'speedometer-outline', title: 'Faculty workload', subtitle: 'Contact hours vs norms', href: '/workload' },
      { icon: 'checkbox-outline', title: 'Tasks', subtitle: 'Assign & track', href: '/tasks' },
      { icon: 'chatbubbles-outline', title: 'Meetings', href: '/meetings' },
      ...commonMore,
    ]} />
  );
}
