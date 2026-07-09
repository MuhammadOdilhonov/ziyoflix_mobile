// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';

const mock = [
  { id: 'n1', title: 'New course added: React Native Bootcamp' },
  { id: 'n2', title: 'Your subscription has been renewed' },
  { id: 'n3', title: 'Alice Johnson uploaded a new video' },
];

export default function NotificationsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notifications</Text>
      <FlatList
        data={mock}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.text}>{item.title}</Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={{ paddingVertical: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1220', padding: 16 },
  title: { color: '#e5e7eb', fontWeight: '900', fontSize: 20, marginBottom: 12 },
  card: { backgroundColor: '#111827', borderColor: '#1f2937', borderWidth: 1, borderRadius: 12, padding: 12 },
  text: { color: '#cbd5e1' },
});
