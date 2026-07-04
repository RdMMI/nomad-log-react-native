import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, ActivityIndicator, ScrollView, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/auth';
import { useRouter } from 'expo-router';

const CATEGORY_COLORS = ['#FFFFFF', '#FFD1DC', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', '#E8BAFF'];

export default function AddMemoryScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(false);

  const [availableCategories, setAvailableCategories] = useState<{name: string, color: string}[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState(CATEGORY_COLORS[0]);
  
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    async function loadCategoriesOffline() {
      const cachedOnline: any = queryClient.getQueryData(['memories', user?.id]) || [];
      const storedOffline = await AsyncStorage.getItem('offline_memories');
      const cachedOffline = storedOffline ? JSON.parse(storedOffline) : [];
      
      const allMemories = [...cachedOnline, ...cachedOffline];
      const uniqueCats: {name: string, color: string}[] = [];
      const map = new Set();

      allMemories.forEach(item => {
        if (item.category_name && !map.has(item.category_name)) {
          map.add(item.category_name);
          uniqueCats.push({ name: item.category_name, color: item.category_color || '#FFFFFF' });
        }
      });

      setAvailableCategories(uniqueCats);
      if (uniqueCats.length === 0) setIsCreatingCategory(true);
      else { setCategoryName(uniqueCats[0].name); setCategoryColor(uniqueCats[0].color); }
    }
    
    if (user) loadCategoriesOffline();
  }, [user]);

  const selectCategory = (cat: {name: string, color: string}) => {
    setCategoryName(cat.name);
    setCategoryColor(cat.color);
    setShowDropdown(false);
  };

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Désolé', "Accès refusé !");
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.5 });
    if (!result.canceled) setImage(result.assets[0].uri);
  }

  async function getLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Désolé', "Accès au GPS refusé !");
    setLoading(true);
    const currentLocation = await Location.getCurrentPositionAsync({});
    setLocation(currentLocation);
    setLoading(false);
  }

  async function saveMemory() {
    if (!title || !image) return Alert.alert('Erreur', 'Titre et photo obligatoires !');
    if (!categoryName) return Alert.alert('Erreur', 'Il faut une catégorie !');

    setLoading(true);

    try {
      const base64 = await FileSystem.readAsStringAsync(image, { encoding: 'base64' });
      const filePath = `${user?.id}/${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage.from('memories').upload(filePath, decode(base64), { contentType: 'image/jpeg' });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('memories').getPublicUrl(filePath);

      const { error: dbError } = await supabase.from('memories').insert({
        user_id: user?.id,
        title: title,
        description: description,
        category_name: categoryName.trim(),
        category_color: categoryColor,
        latitude: location?.coords.latitude || null,
        longitude: location?.coords.longitude || null,
        image_url: publicUrlData.publicUrl,
      });

      if (dbError) throw dbError;

      await queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
      router.back();

    } catch (err: any) {
      const isNetworkError = err.message?.toLowerCase().includes('network') || err.message?.toLowerCase().includes('fetch') || err.message?.toLowerCase().includes('failed');

      if (isNetworkError) {
        Alert.alert(
          'Mode Hors-ligne ✈️',
          'Pas de connexion Internet ! Ton Polaroid est sauvegardé localement.',
          [{
            text: 'OK',
            onPress: async () => {
              const offlineMemory = {
                id: `offline-${Date.now()}`,
                user_id: user?.id,
                title: title,
                description: description,
                category_name: categoryName.trim(),
                category_color: categoryColor,
                latitude: location?.coords.latitude || null,
                longitude: location?.coords.longitude || null,
                image_url: image, 
                is_offline: true,
                created_at: new Date().toISOString()
              };

              const stored = await AsyncStorage.getItem('offline_memories');
              const queue = stored ? JSON.parse(stored) : [];
              queue.push(offlineMemory);
              await AsyncStorage.setItem('offline_memories', JSON.stringify(queue));

              router.back();
            }
          }]
        );
      } else {
        Alert.alert('Erreur', err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.headerTitle}>Nouveau Polaroid 📸</Text>

      <TouchableOpacity style={styles.imagePlaceholder} onPress={takePhoto}>
        {image ? <Image source={{ uri: image }} style={styles.previewImage} /> : <Text style={styles.imagePlaceholderText}>📷 Appuie pour prendre la photo</Text>}
      </TouchableOpacity>

      <TextInput style={styles.input} placeholder="Texte sous la photo (Lieu, Titre...)" value={title} onChangeText={setTitle} />
      <TextInput style={[styles.input, styles.textArea]} placeholder="Raconte ton expérience (Optionnel)..." value={description} onChangeText={setDescription} multiline numberOfLines={3} />

      <Text style={styles.label}>Catégorie du Polaroid :</Text>

      {isCreatingCategory ? (
        <View style={styles.newCategoryBlock}>
          <View style={styles.row}>
            <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="Nom de la nouvelle catégorie..." value={categoryName} onChangeText={setCategoryName} />
            {availableCategories.length > 0 && (
              <TouchableOpacity style={styles.cancelCatButton} onPress={() => setIsCreatingCategory(false)}><Text style={styles.cancelCatText}>❌</Text></TouchableOpacity>
            )}
          </View>
          <Text style={[styles.label, { marginTop: 15 }]}>Couleur associée :</Text>
          <View style={styles.colorContainer}>
            {CATEGORY_COLORS.map(color => (
              <TouchableOpacity key={color} style={[styles.colorCircle, { backgroundColor: color }, categoryColor === color && styles.colorCircleSelected]} onPress={() => setCategoryColor(color)} />
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowDropdown(true)}>
            <View style={[styles.miniColorDot, { backgroundColor: categoryColor }]} />
            <Text style={styles.dropdownText}>{categoryName || "Sélectionner..."}</Text>
            <Text>▼</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.plusButton} onPress={() => { setIsCreatingCategory(true); setCategoryName(''); }}><Text style={styles.plusButtonText}>+</Text></TouchableOpacity>
        </View>
      )}

      <TouchableOpacity style={styles.actionButton} onPress={getLocation}><Text style={styles.actionButtonText}>📍 Récupérer ma position</Text></TouchableOpacity>
      {location && <Text style={styles.gpsText}>GPS validé !</Text>}

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
      ) : (
        <TouchableOpacity style={styles.saveButton} onPress={saveMemory}><Text style={styles.saveButtonText}>Sauvegarder le Polaroid</Text></TouchableOpacity>
      )}
      <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}><Text style={styles.cancelButtonText}>Annuler</Text></TouchableOpacity>

      <Modal visible={showDropdown} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowDropdown(false)}>
          <View style={styles.dropdownMenu}>
            <Text style={styles.dropdownMenuTitle}>Choisis une catégorie</Text>
            {availableCategories.map((cat, index) => (
              <TouchableOpacity key={index} style={styles.dropdownItem} onPress={() => selectCategory(cat)}>
                <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                <Text style={styles.dropdownItemText}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  headerTitle: { fontSize: 28, fontWeight: 'bold', marginBottom: 20, marginTop: 40 },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 15 },
  textArea: { height: 80, textAlignVertical: 'top' },
  imagePlaceholder: { backgroundColor: '#e0e0e0', height: 250, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 15, overflow: 'hidden' },
  imagePlaceholderText: { fontSize: 16, color: '#666', fontWeight: '500' },
  previewImage: { width: '100%', height: '100%' },
  actionButton: { backgroundColor: '#e0e0e0', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 10, marginTop: 15 },
  actionButtonText: { fontSize: 14, fontWeight: '600' },
  gpsText: { textAlign: 'center', color: '#28a745', marginBottom: 15, fontWeight: 'bold' },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 10, color: '#333' },
  row: { flexDirection: 'row', alignItems: 'center' },
  newCategoryBlock: { backgroundColor: '#fff', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  dropdownButton: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  dropdownText: { flex: 1, fontSize: 16 },
  miniColorDot: { width: 15, height: 15, borderRadius: 8, marginRight: 10, borderWidth: 1, borderColor: '#ddd' },
  plusButton: { backgroundColor: '#007AFF', width: 50, height: 50, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  plusButtonText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  cancelCatButton: { padding: 10, marginLeft: 5 },
  cancelCatText: { fontSize: 18 },
  colorContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  colorCircle: { width: 35, height: 35, borderRadius: 20, borderWidth: 1, borderColor: '#ddd' },
  colorCircleSelected: { borderWidth: 3, borderColor: '#007AFF' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  dropdownMenu: { backgroundColor: 'white', borderRadius: 15, padding: 20, elevation: 5 },
  dropdownMenuTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  dropdownItemText: { fontSize: 16 },
  colorDot: { width: 20, height: 20, borderRadius: 10, marginRight: 15, borderWidth: 1, borderColor: '#ddd' },
  saveButton: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  saveButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  cancelButton: { padding: 15, alignItems: 'center', marginBottom: 40 },
  cancelButtonText: { color: '#FF3B30', fontWeight: 'bold', fontSize: 16 },
});