import { useLocalSearchParams } from 'expo-router';

import { Laporan } from '@/components/brand/report/Laporan';

export default function LaporanQuest() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Laporan id={id} />;
}
