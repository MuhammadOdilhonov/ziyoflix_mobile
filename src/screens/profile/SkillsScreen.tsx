import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getSkills, type SkillProgress } from '../../services/apiGamification';

export default function SkillsScreen() {
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [skills, setSkills] = useState<SkillProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSkills()
      .then(setSkills)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 6, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: theme.cardBackground }]} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('skills.title')}</Text>
          <Text style={[styles.headerSub, { color: theme.secondaryText }]}>{t('skills.sub')}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: Math.max(insets.bottom, 20) + 20 }}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : skills.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            <Feather name="trending-up" size={32} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('skills.empty')}</Text>
            <Text style={[styles.emptySub, { color: theme.secondaryText }]}>
              Kurs va podkastlarni o'qiganingiz sari ko'nikmalaringiz shu yerda ko'rinadi.
            </Text>
          </View>
        ) : (
          skills.map((skill) => {
            const pct = Math.min(100, Math.max(0, skill.percent || 0));
            return (
              <View key={skill.id} style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.skillTitle, { color: theme.text }]}>{skill.name}</Text>
                  <Text style={[styles.skillPct, { color: theme.primary }]}>{pct}%</Text>
                </View>
                <View style={[styles.progressBg, { backgroundColor: isDarkMode ? '#1e293b' : '#e2e8f0' }]}>
                  <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: theme.primary }]} />
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 12 },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  emptyCard: { padding: 26, borderRadius: 20, borderWidth: 1, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  card: { padding: 16, borderRadius: 18, borderWidth: 1, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skillTitle: { fontSize: 16, fontWeight: '800' },
  skillPct: { fontSize: 15, fontWeight: '900' },
  progressBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
});
