// ------------- affiche le titre et la description du Polaroid -------

// import React from 'react';
// import { View, Text, StyleSheet } from 'react-native';

// export function PolaroidCard({ title, description }: { title: string, description?: string }) {
//   return (
//     <View style={styles.card}>
//       <Text style={styles.title}>{title}</Text>
//       {description && <Text style={styles.description}>{description}</Text>}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   card: { padding: 15, backgroundColor: '#FFF', borderRadius: 5 },
//   title: { fontSize: 24, fontWeight: 'bold' },
//   description: { fontSize: 14, color: '#555', marginTop: 10 }
// });


// ---------------Test Unitaire d'Interaction----------------

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export function PolaroidCard({ id, title, description, onDelete }: { id: string, title: string, description?: string, onDelete?: (id: string) => void }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {description && <Text style={styles.description}>{description}</Text>}
      
      {onDelete && (
        <TouchableOpacity style={styles.deleteButton} onPress={() => onDelete(id)}>
          <Text style={styles.deleteText}>Supprimer</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, backgroundColor: '#FFF', borderRadius: 5, marginBottom: 10 },
  title: { fontSize: 24, fontWeight: 'bold' },
  description: { fontSize: 14, color: '#555', marginTop: 10 },
  deleteButton: { marginTop: 15, padding: 10, backgroundColor: '#FF3B30', borderRadius: 5, alignItems: 'center' },
  deleteText: { color: 'white', fontWeight: 'bold' }
});


