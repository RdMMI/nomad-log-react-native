import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, Alert, Modal } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/auth';
import { useRouter, useLocalSearchParams } from 'expo-router';

const CATEGORY_COLORS = ['#FFFFFF', '#FFD1DC', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', '#E8BAFF'];

export default function EditMemoryScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [availableCategories, setAvailableCategories] = useState<{name: string, color: string}[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState('#FFFFFF');
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    async function fetchData() {
      const { data: allMemories } = await supabase.from('memories').select('category_name, category_color').eq('user_id', user?.id);
      if (allMemories) {
        const uniqueCats: {name: string, color: string}[] = [];
        const map = new Set();
        allMemories.forEach(item => {
          if (item.category_name && !map.has(item.category_name)) {
            map.add(item.category_name);
            uniqueCats.push({ name: item.category_name, color: item.category_color || '#FFFFFF' });
          }
        });
        setAvailableCategories(uniqueCats);
      }

      const { data: memory } = await supabase.from('memories').select('*').eq('id', id).single();
      if (memory) {
        setTitle(memory.title);
        setDescription(memory.description || '');
        setCategoryName(memory.category_name || 'Sans catégorie');
        setCategoryColor(memory.category_color || '#FFFFFF');
      }
      setFetching(false);
    }
    if (user && id) fetchData();
  }, [user, id]);

  async function updateMemory() {
    if (!title) return Alert.alert('Erreur', 'Le titre est obligatoire !');
    
    setLoading(true);
    const { error } = await supabase.from('memories').update({
      title: title,
      description: description,
      category_name: categoryName,
      category_color: categoryColor,
    }).eq('id', id);
    
    setLoading(false);

    if (error) Alert.alert('Erreur', error.message);
    else {
      await queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
      router.back();
    }
  }

  if (fetching) return <ActivityIndicator size="large" color="#007AFF" style={{ flex: 1, justifyContent: 'center' }} />;

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.headerTitle}>Modifier le Polaroid ✏️</Text>
      <Text style={styles.infoText}>La photo et le GPS ne peuvent pas être modifiés pour conserver l'authenticité du souvenir.</Text>

      <TextInput style={styles.input} placeholder="Titre" value={title} onChangeText={setTitle} />
      <TextInput style={[styles.input, styles.textArea]} placeholder="Description" value={description} onChangeText={setDescription} multiline />

      <Text style={styles.label}>Changer de Catégorie :</Text>
      <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowDropdown(true)}>
        <View style={[styles.miniColorDot, { backgroundColor: categoryColor }]} />
        <Text style={styles.dropdownText}>{categoryName}</Text>
        <Text>▼</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
      ) : (
        <TouchableOpacity style={styles.saveButton} onPress={updateMemory}>
          <Text style={styles.saveButtonText}>Mettre à jour</Text>
        </TouchableOpacity>
      )}
      
      <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
        <Text style={styles.cancelButtonText}>Annuler</Text>
      </TouchableOpacity>

      <Modal visible={showDropdown} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowDropdown(false)}>
          <View style={styles.dropdownMenu}>
            <Text style={styles.dropdownMenuTitle}>Choisis une catégorie</Text>
            {availableCategories.map((cat, index) => (
              <TouchableOpacity key={index} style={styles.dropdownItem} onPress={() => { setCategoryName(cat.name); setCategoryColor(cat.color); setShowDropdown(false); }}>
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
  headerTitle: { fontSize: 28, fontWeight: 'bold', marginBottom: 10, marginTop: 40 },
  infoText: { color: '#666', fontStyle: 'italic', marginBottom: 20 },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 15 },
  textArea: { height: 80, textAlignVertical: 'top' },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 10, color: '#333' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 30 },
  dropdownText: { flex: 1, fontSize: 16 },
  miniColorDot: { width: 15, height: 15, borderRadius: 8, marginRight: 10, borderWidth: 1, borderColor: '#ddd' },
  saveButton: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  saveButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  cancelButton: { padding: 15, alignItems: 'center' },
  cancelButtonText: { color: '#FF3B30', fontWeight: 'bold', fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  dropdownMenu: { backgroundColor: 'white', borderRadius: 15, padding: 20, elevation: 5 },
  dropdownMenuTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  dropdownItemText: { fontSize: 16 },
  colorDot: { width: 20, height: 20, borderRadius: 10, marginRight: 15, borderWidth: 1, borderColor: '#ddd' }
});