import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/auth';

export default function MapScreen() {
  const { user } = useAuth();
  
  const [region, setRegion] = useState<Region | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(true);

  useEffect(() => {
    async function getUserLocation() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setRegion({
            latitude: 46.2276,
            longitude: 2.2137,
            latitudeDelta: 10.0,
            longitudeDelta: 10.0,
          });
          setLoadingLocation(false);
          return;
        }

        const currentLocation = await Location.getCurrentPositionAsync({});
        setRegion({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingLocation(false);
      }
    }

    getUserLocation();
  }, []);

  const { data: memories, isLoading: isLoadingMemories } = useQuery({
    queryKey: ['memories', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('memories').select('*');
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  if (loadingLocation || isLoadingMemories) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Localisation en cours... 📍</Text>
      </View>
    );
  }

  const memoriesWithLocation = memories?.filter(m => m.latitude && m.longitude) || [];

  return (
    <View style={styles.container}>
      {memoriesWithLocation.length === 0 && (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>Aucun souvenir avec GPS à afficher !</Text>
        </View>
      )}

      <MapView 
        style={styles.map}
        region={region || undefined}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {memoriesWithLocation.map((memory) => (
          <Marker
            key={memory.id}
            coordinate={{ 
              latitude: memory.latitude, 
              longitude: memory.longitude 
            }}
            title={memory.title}
            description={memory.description || 'Mon beau souvenir'}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: '100%', height: '100%' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666', fontWeight: '500' },
  noDataContainer: { position: 'absolute', top: 20, left: 20, right: 20, backgroundColor: 'white', padding: 15, borderRadius: 10, zIndex: 1, elevation: 5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5 },
  noDataText: { textAlign: 'center', fontWeight: 'bold' }
});