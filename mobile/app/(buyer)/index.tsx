import { Redirect, type Href } from 'expo-router';

export default function BuyerIndex() {
  return <Redirect href={'/(buyer)/home' as Href} />;
}

