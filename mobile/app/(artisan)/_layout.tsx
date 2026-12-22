import { Tabs } from 'expo-router';
import { TabIcon } from '@/components/layout/TabIcon';
import { colors } from '@/constants/theme';

export default function ArtisanTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedText,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="dashboard/index"
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="dashboard" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="marketplace/index"
        options={{
          title: 'Marketplace',
          tabBarLabel: 'Market',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="marketplace" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="create/index"
        options={{
          title: 'Create Product',
          tabBarLabel: 'Create',
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '700',
            color: colors.primary,
          },
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="create" color={color} focused={focused} prominent />
          ),
        }}
      />
      <Tabs.Screen
        name="orders/index"
        options={{
          title: 'Orders',
          tabBarLabel: 'Orders',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="orders" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile/index"
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="profile" color={color} focused={focused} />
          ),
        }}
      />

      {/* Drill-down routes hidden from tab bar */}
      <Tabs.Screen
        name="products/index"
        options={{
          href: null,
          title: 'My Products',
        }}
      />
      <Tabs.Screen
        name="products/[id]"
        options={{
          href: null,
          title: 'Edit Product',
        }}
      />
      <Tabs.Screen
        name="orders/[id]"
        options={{
          href: null,
          title: 'Order Details',
        }}
      />
    </Tabs>
  );
}
