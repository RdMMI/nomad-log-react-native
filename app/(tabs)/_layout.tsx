import { Tabs } from 'expo-router';
import { Text } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
      tabBarActiveTintColor: '#007AFF',
      headerShown: true,
    }}>
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: 'Mon Journal',
          tabBarIcon: () => <Text style={{ fontSize: 24 }}>📖</Text>
        }} 
      />
      
      <Tabs.Screen 
        name="map" 
        options={{ 
          title: 'Carte',
          tabBarIcon: () => <Text style={{ fontSize: 24 }}>🗺️</Text>
        }} 
      />
    </Tabs>
  );
}