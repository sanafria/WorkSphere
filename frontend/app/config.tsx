import { ListScreen } from '@/src/components/ListScreen';

export default function Config() {
  return (
    <ListScreen
      title="Academic config" testID="config-screen" path="/admin/config"
      keyOf={(x) => x.config_key}
      map={(x) => ({ title: x.description || x.config_key, subtitle: x.config_key, badge: String(x.config_value) })}
      emptyText="No configuration found."
      emptyIcon="settings-outline"
    />
  );
}
