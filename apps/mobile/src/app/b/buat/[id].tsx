import { useLocalSearchParams } from 'expo-router';

import { BuatQuest } from '@/components/brand/create/BuatQuest';

export default function UbahQuestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BuatQuest id={id} />;
}
