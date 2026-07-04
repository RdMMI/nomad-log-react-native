import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, Alert, Modal } from 'react-native';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/auth';
import { useRouter } from 'expo-router';

const CATEGORY_COLORS = ['#FFFFFF', '#FFD1DC', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', '#E8BAFF'];

export default function CategoriesManagerScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [editingCat, setEditingCat] = useState<{ oldName: string, newName: string, newColor: string } | null>(null);

  const { data: memories, isLoading } = useQuery({
    queryKey: ['memories', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('memories').select('*');
      return data;
    },
    enabled: !!user?.id,
  });

  const uniqueCategories = Array.from(new Set(memories?.map(m => m.category_name).filter(Boolean)));
  const categoriesData = uniqueCategories.map(catName => {
    const memory = memories?.find(m => m.category_name === catName);
    return { name: catName, color: memory?.category_color || '#FFFFFF' };
  }).filter(c => c.name !== 'Sans catégorie');

  const deleteCategory = (catName: string) => {
    Alert.alert('Supprimer la catégorie', `Les photos de "${catName}" deviendront "Sans catégorie". Continuer ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Confirmer', style: 'destructive', onPress: async () => {
          await supabase.from('memories').update({ category_name: 'Sans catégorie', category_color: '#FFFFFF' })
            .eq('category_name', catName).eq('user_id', user?.id);
          queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
      }}
    ]);
  };

  const saveEdit = async () => {
    if (!editingCat || !editingCat.newName.trim()) return;
    
    await supabase.from('memories').update({ 
      category_name: editingCat.newName.trim(), 
      category_color: editingCat.newColor 
    }).eq('category_name', editingCat.oldName).eq('user_id', user?.id);

    queryClient.invalidateQueries({ queryKey: ['memories', user?.id] });
    setEditingCat(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.backButton}>◀ Retour</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Catégories</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 50 }} />
      ) : (
        <ScrollView style={{ flex: 1 }}>
          {categoriesData.length === 0 ? (
            <Text style={styles.emptyText}>Tu n'as pas encore créé de catégorie personnalisée.</Text>
          ) : (
            categoriesData.map((cat, index) => (
              <View key={index} style={styles.catRow}>
                <View style={styles.catInfo}>
                  <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                  <Text style={styles.catName}>{cat.name as string}</Text>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => setEditingCat({ oldName: cat.name as string, newName: cat.name as string, newColor: cat.color })}>
                    <Text>✏️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => deleteCategory(cat.name as string)}>
                    <Text>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={!!editingCat} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Modifier la catégorie</Text>
            
            <TextInput 
              style={styles.input} 
              value={editingCat?.newName} 
              onChangeText={(text) => setEditingCat(prev => prev ? {...prev, newName: text} : null)} 
            />
            
            <View style={styles.colorContainer}>
              {CATEGORY_COLORS.map(color => (
                <TouchableOpacity key={color}
                  style={[styles.colorCircle, { backgroundColor: color }, editingCat?.newColor === color && styles.colorCircleSelected]}
                  onPress={() => setEditingCat(prev => prev ? {...prev, newColor: color} : null)}
                />
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.btn, styles.cancelBtn]} onPress={() => setEditingCat(null)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.saveBtn]} onPress={saveEdit}>
                <Text style={styles.saveText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', paddingTop: 50 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  backButton: { fontSize: 16, color: '#007AFF', fontWeight: '600', marginRight: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', color: '#666', marginTop: 40 },
  catRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'white', padding: 15, marginHorizontal: 20, marginBottom: 10, borderRadius: 10, elevation: 2 },
  catInfo: { flexDirection: 'row', alignItems: 'center' },
  colorDot: { width: 20, height: 20, borderRadius: 10, marginRight: 15, borderWidth: 1, borderColor: '#ddd' },
  catName: { fontSize: 18, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 15 },
  iconBtn: { padding: 5 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: 'white', padding: 20, borderRadius: 15 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 20 },
  colorContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  colorCircle: { width: 35, height: 35, borderRadius: 20, borderWidth: 1, borderColor: '#ddd' },
  colorCircleSelected: { borderWidth: 3, borderColor: '#007AFF' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  btn: { flex: 1, padding: 15, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#EEE' },
  saveBtn: { backgroundColor: '#007AFF' },
  cancelText: { fontWeight: '600', color: '#333' },
  saveText: { fontWeight: 'bold', color: 'white' },
});