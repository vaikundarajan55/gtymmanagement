import { useLocalSearchParams } from 'expo-router';
import ResourceScreen from '../../components/ResourceScreen';
import { Card, Empty, Screen } from '../../components/ui';
import { RESOURCES } from '../../admin/resources';

// /admin/users, /admin/trainers, /admin/fees, /admin/orders, /admin/contacts,
// /admin/enquiries, /admin/classes, /admin/banners, /admin/bookings
export default function AdminResource() {
  const { resource } = useLocalSearchParams();
  const config = RESOURCES[resource];
  if (!config) return <Screen><Card><Empty icon="help-circle" title="Unknown module" /></Card></Screen>;
  return <ResourceScreen key={resource} config={config} />;
}
