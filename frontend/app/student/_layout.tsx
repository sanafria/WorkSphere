import { RoleTabs } from '@/src/components/RoleTabs';

export default function StudentLayout() {
  return (
    <RoleTabs role="student" tabs={[
      { name: 'index', title: 'Home', icon: 'home', sf: 'house.fill' },
      { name: 'academics', title: 'Academics', icon: 'school', sf: 'graduationcap.fill' },
      { name: 'schedule', title: 'Schedule', icon: 'calendar', sf: 'calendar' },
      { name: 'more', title: 'More', icon: 'grid', sf: 'square.grid.2x2.fill' },
    ]} />
  );
}
