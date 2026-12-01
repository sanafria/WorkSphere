import { RoleTabs } from '@/src/components/RoleTabs';

export default function HodLayout() {
  return (
    <RoleTabs role="hod" tabs={[
      { name: 'index', title: 'Home', icon: 'home', sf: 'house.fill' },
      { name: 'students', title: 'Students', icon: 'people', sf: 'person.3.fill' },
      { name: 'approvals', title: 'Approvals', icon: 'checkmark-circle', sf: 'checkmark.seal.fill' },
      { name: 'more', title: 'More', icon: 'grid', sf: 'square.grid.2x2.fill' },
    ]} />
  );
}
