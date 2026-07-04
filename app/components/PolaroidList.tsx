// -------------Test de Rendu Conditionnel---------------

import React from 'react';
import { FlatList, Text, StyleSheet } from 'react-native';
import { PolaroidCard } from './PolaroidCard';

export function PolaroidList({ memories }: { memories: any[] }) {
  if (!memories || memories.length === 0) {
    return <Text style={styles.emptyText}>Aucun souvenir dans cette catégorie. 🌍</Text>;
  }

  return (
    <FlatList
      data={memories}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <PolaroidCard 
          id={item.id} 
          title={item.title} 
          description={item.description} 
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  emptyText: { textAlign: 'center', color: '#666', marginTop: 40, fontSize: 16 }
});