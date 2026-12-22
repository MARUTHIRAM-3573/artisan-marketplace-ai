import { Redirect, type Href } from 'expo-router';

export default function ArtisanIndex() {
  return <Redirect href={'/(artisan)/dashboard' as Href} />;
}

