// app/(tabs)/_layout.tsx
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#c00',
        tabBarInactiveTintColor: '#666',
        tabBarStyle: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#ddd' },
        headerStyle: { backgroundColor: '#c00' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Tickets Activos',
          tabBarIcon: ({ color }) => <Ionicons name="list" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="crear"
        options={{
          title: 'Crear Ticket',
          tabBarIcon: ({ color }) => <Ionicons name="add-circle" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="finalizado"
        options={{
          title: 'Tickets Finalizados',
          tabBarIcon: ({ color }) => <Ionicons name="checkmark-done" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="ticket/[id]"
        options={{
          title: 'Modificar Ticket',
          tabBarIcon: ({ color }) => <Ionicons name="pencil-outline" size={28} color={color} />,
        }}
      />
    </Tabs>
  );
}
