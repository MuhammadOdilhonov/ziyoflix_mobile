// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';

export default function TeacherProfileScreen({ navigation }) {
  const { theme } = useTheme();

  // Fake teacher data
  const teacher = {
    name: 'Alisher Karimov',
    email: 'alisher.karimov@example.com',
    phone: '+998 90 123 45 67',
    subject: 'Dasturlash',
    experience: '5 yil',
    education: 'Toshkent Axborot Texnologiyalari Universiteti',
    bio: 'React Native va JavaScript bo\'yicha tajribali o\'qituvchi. 5 yildan ortiq tajribaga ega.',
    totalClasses: 3,
    totalStudents: 73,
    totalAssignments: 45,
  };

  const stats = [
    { icon: 'book', label: 'Sinflar', value: teacher.totalClasses, color: '#1976d2' },
    { icon: 'users', label: 'O\'quvchilar', value: teacher.totalStudents, color: '#388e3c' },
    { icon: 'clipboard', label: 'Topshiriqlar', value: teacher.totalAssignments, color: '#f57c00' },
  ];

  const menuItems = [
    { icon: 'user', label: 'Shaxsiy ma\'lumotlar', screen: 'EditProfile' },
    { icon: 'settings', label: 'Sozlamalar', screen: 'Settings' },
    { icon: 'help-circle', label: 'Yordam', screen: 'Help' },
    { icon: 'log-out', label: 'Chiqish', action: 'logout', color: '#d32f2f' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profil</Text>
        <TouchableOpacity style={styles.editButton}>
          <Feather name="edit-2" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Info */}
        <View style={[styles.profileSection, { backgroundColor: theme.cardBackground }]}>
          <View style={[styles.avatarLarge, { backgroundColor: theme.primary }]}>
            <Text style={styles.avatarTextLarge}>
              {teacher.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.name, { color: theme.text }]}>{teacher.name}</Text>
          <Text style={[styles.subject, { color: theme.secondaryText }]}>{teacher.subject}</Text>

          <View style={styles.contactInfo}>
            <View style={styles.contactItem}>
              <Feather name="mail" size={16} color={theme.secondaryText} />
              <Text style={[styles.contactText, { color: theme.secondaryText }]}>
                {teacher.email}
              </Text>
            </View>
            <View style={styles.contactItem}>
              <Feather name="phone" size={16} color={theme.secondaryText} />
              <Text style={[styles.contactText, { color: theme.secondaryText }]}>
                {teacher.phone}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          {stats.map((stat, index) => (
            <View
              key={index}
              style={[styles.statCard, { backgroundColor: theme.cardBackground }]}
            >
              <View style={[styles.statIcon, { backgroundColor: stat.color + '20' }]}>
                <Feather name={stat.icon} size={24} color={stat.color} />
              </View>
              <Text style={[styles.statValue, { color: theme.text }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: theme.secondaryText }]}>
                {stat.label}
              </Text>
            </View>
          ))}
        </View>

        {/* About */}
        <View style={[styles.section, { backgroundColor: theme.cardBackground }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Haqida</Text>
          <Text style={[styles.bio, { color: theme.secondaryText }]}>{teacher.bio}</Text>

          <View style={styles.infoRow}>
            <Feather name="briefcase" size={18} color={theme.secondaryText} />
            <Text style={[styles.infoText, { color: theme.secondaryText }]}>
              Tajriba: {teacher.experience}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Feather name="award" size={18} color={theme.secondaryText} />
            <Text style={[styles.infoText, { color: theme.secondaryText }]}>
              {teacher.education}
            </Text>
          </View>
        </View>

        {/* Menu */}
        <View style={[styles.section, { backgroundColor: theme.cardBackground }]}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                index < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
              ]}
              onPress={() => {
                if (item.action === 'logout') {
                  // Handle logout
                } else if (item.screen) {
                  navigation.navigate(item.screen);
                }
              }}
            >
              <Feather
                name={item.icon}
                size={20}
                color={item.color || theme.text}
              />
              <Text
                style={[
                  styles.menuItemText,
                  { color: item.color || theme.text },
                ]}
              >
                {item.label}
              </Text>
              <Feather name="chevron-right" size={20} color={theme.secondaryText} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 40,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
    marginLeft: 12,
  },
  editButton: {
    padding: 8,
  },
  profileSection: {
    alignItems: 'center',
    padding: 24,
    marginBottom: 16,
  },
  avatarLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarTextLarge: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '600',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  subject: {
    fontSize: 16,
    marginBottom: 16,
  },
  contactInfo: {
    width: '100%',
    gap: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactText: {
    fontSize: 14,
    marginLeft: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  bio: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    marginLeft: 12,
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  menuItemText: {
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
});
