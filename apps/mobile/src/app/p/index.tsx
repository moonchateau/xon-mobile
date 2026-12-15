import { Redirect } from 'expo-router';

/** `/p` → `/p/beranda`, like the mockup's index route. */
export default function PlayerIndex() {
  return <Redirect href="/p/beranda" />;
}
