import { RoleTabs } from '@/src/components/RoleTabs';

export default function AdminLayout() {
  return (
    <RoleTabs role="admin" tabs={[
      { name: 'index', title: 'Home', icon: 'home', sf: 'house.fill' },
      { name: 'users', title: 'Users', icon: 'people', sf: 'person.2.fill' },
      { name: 'departments', title: 'Depts', icon: 'business', sf: 'building.2.fill' },
      { name: 'more', title: 'More', icon: 'grid', sf: 'square.grid.2x2.fill' },
    ]} />
  );
}
