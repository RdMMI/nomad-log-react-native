import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/auth';

export default function MemoryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [memory, setMemory] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMemory() {
      const stored = await AsyncStorage.getItem('offline_memories');
      const offlineMemories = stored ? JSON.parse(stored) : [];
      const offlineMatch = offlineMemories.find((m: any) => m.id === id);

      if (offlineMatch) {
        setMemory(offlineMatch);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.from('memories').select('*').eq('id', id).single();
      if (data) {
        setMemory(data);
      }
      setLoading(false);
    }
    
    if (id) loadMemory();
  }, [id]);

  const deleteMemory = () => {
    Alert.alert('Supprimer', 'Veux-tu vraiment brûler ce Polaroid ? 🔥', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
          const { error } = await supabase.from('memories').delete().eq('id', id);
          if (error) {
            Alert.alert('Erreur', error.message);
          } else {
            queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
            router.back();
          }
      }}
    ]);
  };

  if (loading) return <ActivityIndicator size="large" color="#007AFF" style={styles.center} />;

  if (!memory) return (
    <View style={styles.center}>
      <Text style={styles.errorText}>Souvenir introuvable.</Text>
      <TouchableOpacity onPress={() => router.back()}><Text style={styles.backBtn}>Retour</Text></TouchableOpacity>
    </View>
  );

  return (
    <Animated.ScrollView 
      style={styles.container} 
      bounces={false}
      entering={FadeInDown.duration(800).springify()} 
    >
      
      <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
        <Text style={styles.closeButtonText}>◀</Text>
      </TouchableOpacity>

      {!memory.is_offline && (
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.actionIcon} onPress={() => router.push(`/edit?id=${memory.id}` as any)}>
            <Text style={styles.actionText}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionIcon} onPress={deleteMemory}>
            <Text style={styles.actionText}>🗑️</Text>
          </TouchableOpacity>
        </View>
      )}

      {memory.image_url ? (
        <Image source={{ uri: memory.image_url }} style={styles.fullImage} />
      ) : (
        <View style={[styles.fullImage, styles.placeholder]} />
      )}

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{memory.title}</Text>
          <View style={[styles.badge, { backgroundColor: memory.category_color || '#EEE' }]}>
            <Text style={styles.badgeText}>{memory.category_name}</Text>
          </View>
        </View>

        {memory.description ? (
          <Text style={styles.description}>{memory.description}</Text>
        ) : (
          <Text style={styles.noDescription}>Aucune description pour ce souvenir.</Text>
        )}

        {memory.latitude && memory.longitude && (
          <View style={styles.mapContainer}>
            <Text style={styles.mapTitle}>📍 Lieu de l'anecdote</Text>
            <View style={styles.mapWrapper}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: memory.latitude,
                  longitude: memory.longitude,
                  latitudeDelta: 0.005,
                  longitudeDelta: 0.005,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
              >
                <Marker coordinate={{ latitude: memory.latitude, longitude: memory.longitude }} />
              </MapView>
            </View>
          </View>
        )}
      </View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 18, color: '#666', marginBottom: 20 },
  backBtn: { color: '#007AFF', fontSize: 16, fontWeight: 'bold' },
  
  fullImage: { width: '100%', height: 400, backgroundColor: '#CCC' },
  placeholder: { justifyContent: 'center', alignItems: 'center' },
  
  closeButton: { position: 'absolute', top: 50, left: 20, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.5)', width: 45, height: 45, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  closeButtonText: { color: 'white', fontSize: 20, fontWeight: 'bold', marginLeft: -3 },

  actionsContainer: { position: 'absolute', top: 50, right: 20, zIndex: 10, flexDirection: 'row', gap: 10 },
  actionIcon: { backgroundColor: 'rgba(0,0,0,0.5)', width: 45, height: 45, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  actionText: { fontSize: 18 },

  content: { padding: 25, marginTop: -30, backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
  badge: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  badgeText: { fontWeight: 'bold', color: '#333' },

  description: { fontSize: 16, lineHeight: 24, color: '#444', marginBottom: 30 },
  noDescription: { fontSize: 16, fontStyle: 'italic', color: '#999', marginBottom: 30 },

  mapContainer: { marginTop: 10, marginBottom: 50 },
  mapTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  mapWrapper: { height: 200, borderRadius: 15, overflow: 'hidden', borderWidth: 1, borderColor: '#EEE' },
  map: { width: '100%', height: '100%' }
});