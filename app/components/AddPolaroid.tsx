import React, { useState } from 'react';
import { View, TextInput, Button, StyleSheet } from 'react-native';

export function AddPolaroid({ onAdd }: { onAdd: (note: { title: string; description: string }) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  return (
    <View style={styles.container}>
      <TextInput 
        placeholder="Titre" 
        value={title} 
        onChangeText={setTitle} 
        style={styles.input} 
      />
      <TextInput 
        placeholder="Description" 
        value={description} 
        onChangeText={setDescription} 
        style={styles.input} 
      />
      
      <Button 
        title="Ajouter ce souvenir" 
        onPress={() => onAdd({ title, description })} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: 'white', borderRadius: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 10, marginBottom: 15, borderRadius: 5 }
});