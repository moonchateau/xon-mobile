import { Redirect } from 'expo-router';

/** `/b` → `/b/beranda`, like the mockup's index route. */
export default function BrandIndex() {
  return <Redirect href="/b/beranda" />;
}
