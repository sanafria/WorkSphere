import { RoleTabs } from '@/src/components/RoleTabs';

export default function FacultyLayout() {
  return (
    <RoleTabs role="faculty" tabs={[
      { name: 'index', title: 'Home', icon: 'home', sf: 'house.fill' },
      { name: 'classes', title: 'Classes', icon: 'book', sf: 'book.fill' },
      { name: 'mentees', title: 'Mentees', icon: 'people', sf: 'person.2.fill' },
      { name: 'more', title: 'More', icon: 'grid', sf: 'square.grid.2x2.fill' },
    ]} />
  );
}
