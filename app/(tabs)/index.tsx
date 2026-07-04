import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/auth';

export default function JournalScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [offlineMemories, setOfflineMemories] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const { data: memories, isLoading, refetch } = useQuery({
    queryKey: ['memories', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('memories').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity style={styles.headerLogoutButton} onPress={handleSignOut}>
          <Text style={styles.headerLogoutText}>Déconnexion</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      async function loadOffline() {
        const stored = await AsyncStorage.getItem('offline_memories');
        if (stored) setOfflineMemories(JSON.parse(stored));
      }
      loadOffline();
    }, [])
  );

  useEffect(() => {
    async function syncOfflineQueue() {
      if (isSyncing || offlineMemories.length === 0 || !memories) return;
      setIsSyncing(true);

      let syncedCount = 0;
      const remainingQueue = []; 

      for (const item of offlineMemories) {
        try {
          let finalUrl = item.image_url;

          if (item.image_url && item.image_url.startsWith('file://')) {
            const base64 = await FileSystem.readAsStringAsync(item.image_url, { encoding: 'base64' });
            const filePath = `${user?.id}/${Date.now()}-sync.jpg`;
            const { error: uploadError } = await supabase.storage.from('memories').upload(filePath, decode(base64), { contentType: 'image/jpeg' });
            
            if (uploadError) throw uploadError; 
            
            const { data: publicUrlData } = supabase.storage.from('memories').getPublicUrl(filePath);
            finalUrl = publicUrlData.publicUrl;
          }

          const { error: dbError } = await supabase.from('memories').insert({
            user_id: user?.id,
            title: item.title,
            description: item.description,
            category_name: item.category_name,
            category_color: item.category_color,
            latitude: item.latitude,
            longitude: item.longitude,
            image_url: finalUrl,
          });

          if (dbError) throw dbError;
          syncedCount++;

        } catch (e) {
          console.log("Réseau indisponible, on garde le Polaroid au chaud pour plus tard.");
          remainingQueue.push(item); 
        }
      }

      if (remainingQueue.length === 0) {
        await AsyncStorage.removeItem('offline_memories');
      } else {
        await AsyncStorage.setItem('offline_memories', JSON.stringify(remainingQueue));
      }
      
      setOfflineMemories(remainingQueue);
      setIsSyncing(false);

      if (syncedCount > 0) {
        queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
        Alert.alert('Synchronisation réussie 🔄', `${syncedCount} Polaroid(s) sauvegardé(s) sur le Cloud !`);
      }
    }

    syncOfflineQueue();
  }, [memories, offlineMemories]);

  const handleSignOut = () => supabase.auth.signOut();

  const deleteMemory = (id: string) => {
    Alert.alert('Supprimer', 'Veux-tu vraiment brûler ce Polaroid ? 🔥', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
          const { error } = await supabase.from('memories').delete().eq('id', id);
          if (error) Alert.alert('Erreur', error.message);
          else queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
      }}
    ]);
  };

  const categories = Array.from(new Set([...(memories || []), ...offlineMemories].map(m => m.category_name).filter(Boolean)));
  
  const displayedOnline = selectedCategory ? memories?.filter(m => m.category_name === selectedCategory) : memories;
  const displayedOffline = selectedCategory ? offlineMemories.filter(m => m.category_name === selectedCategory) : offlineMemories;
  
  const allMemoriesCombined = [...displayedOffline, ...(displayedOnline || [])];

  return (
    <View style={styles.container}>
      
      <View style={styles.filterContainer}>
        <TouchableOpacity style={styles.manageButtonStatic} onPress={() => router.push('/categories' as any)}>
          <Text style={styles.manageTextStatic}>⚙️ Gérer</Text>
        </TouchableOpacity>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity style={[styles.filterPill, !selectedCategory && styles.filterPillActive]} onPress={() => setSelectedCategory(null)}>
            <Text style={[styles.filterText, !selectedCategory && styles.filterTextActive]}>Tout</Text>
          </TouchableOpacity>
          {categories.map((cat: any) => (
            <TouchableOpacity key={cat} style={[styles.filterPill, selectedCategory === cat && styles.filterPillActive]} onPress={() => setSelectedCategory(cat)}>
              <Text style={[styles.filterText, selectedCategory === cat && styles.filterTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isLoading && allMemoriesCombined.length === 0 ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={allMemoriesCombined}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={<Text style={styles.emptyText}>Aucun souvenir dans cette catégorie. 🌍</Text>}
          renderItem={({ item }) => (
            <Animated.View 
              entering={FadeIn.duration(800)}
              exiting={FadeOut.duration(500)}
              layout={LinearTransition.duration(600)}
              style={[styles.polaroidCard, { backgroundColor: item.category_color || '#FFFFFF' }]}
            >
              
              {item.is_offline && (
                <View style={styles.offlineBadge}>
                  <Text style={styles.offlineBadgeText}>⏳ En attente de connexion...</Text>
                </View>
              )}

              {!item.is_offline && (
                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.actionIcon} onPress={() => router.push(`/edit?id=${item.id}` as any)}><Text>✏️</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.actionIcon} onPress={() => deleteMemory(item.id)}><Text>🗑️</Text></TouchableOpacity>
                </View>
              )}

              <TouchableOpacity activeOpacity={0.9} onPress={() => router.push(`/memory/${item.id}` as any)}>
                
                {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.polaroidImage} /> : <View style={[styles.polaroidImage, styles.imagePlaceholder]} />}
                
                <View style={styles.polaroidTextContainer}>
                  <Text style={styles.polaroidTitle}>{item.title}</Text>
                  {item.latitude && <Text style={styles.polaroidLocation}>📍 {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}</Text>}
                  {item.description && <Text style={styles.polaroidDescription}>{item.description}</Text>}
                </View>

              </TouchableOpacity>
              
            </Animated.View>
          )}
        />
      )}

      <TouchableOpacity style={styles.fabButton} onPress={() => router.push('/add' as any)}><Text style={styles.fabText}>+</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EFEFEF' },
  emptyText: { textAlign: 'center', color: '#666', marginTop: 40, fontSize: 16 },
  
  filterContainer: { backgroundColor: '#FFF', paddingVertical: 10, borderBottomWidth: 1, borderColor: '#DDD', flexDirection: 'row', alignItems: 'center' },
  manageButtonStatic: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#007AFF', marginLeft: 15, marginRight: 5 },
  manageTextStatic: { color: '#007AFF', fontWeight: 'bold' },
  filterScroll: { paddingRight: 20, gap: 10, alignItems: 'center' },
  filterPill: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F0F0F0' },
  filterPillActive: { backgroundColor: '#007AFF' },
  filterText: { color: '#333', fontWeight: '600' },
  filterTextActive: { color: '#FFF' },
  
  polaroidCard: { padding: 15, paddingBottom: 25, marginBottom: 30, borderRadius: 2, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 5 },
  cardActions: { position: 'absolute', top: 25, right: 25, zIndex: 10, flexDirection: 'row', gap: 10 },
  actionIcon: { backgroundColor: 'rgba(255,255,255,0.8)', width: 35, height: 35, borderRadius: 17.5, justifyContent: 'center', alignItems: 'center' },
  polaroidImage: { width: '100%', height: 300, backgroundColor: '#CCC' },
  imagePlaceholder: { justifyContent: 'center', alignItems: 'center' },
  polaroidTextContainer: { marginTop: 15, alignItems: 'center' },
  polaroidTitle: { fontSize: 24, fontStyle: 'italic', color: '#333', textAlign: 'center' },
  polaroidLocation: { fontSize: 12, color: '#666', marginTop: 5 },
  polaroidDescription: { fontSize: 14, color: '#555', marginTop: 10, textAlign: 'center', fontStyle: 'italic' },
  
  fabButton: { position: 'absolute', bottom: 30, right: 20, backgroundColor: '#007AFF', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5 },
  fabText: { color: 'white', fontSize: 32, fontWeight: '300', marginBottom: 4 },
  
  headerLogoutButton: { marginRight: 15, paddingVertical: 5, paddingHorizontal: 10, backgroundColor: '#FFF0F0', borderRadius: 8 },
  headerLogoutText: { color: '#FF3B30', fontSize: 14, fontWeight: 'bold' },
  
  offlineBadge: { position: 'absolute', top: 25, left: 25, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 5 },
  offlineBadgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' }
});