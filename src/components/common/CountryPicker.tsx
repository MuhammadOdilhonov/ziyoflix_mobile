// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, FlatList } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../../context/ThemeContext';

const COUNTRIES = [
    { code: '+998', country: "O'zbekiston", mask: '99 999 99 99' },
    { code: '+1', country: "AQSH/Kanada", mask: '999 999 9999' },
    { code: '+7', country: "Qozog'iston/Rossiya", mask: '999 999 99 99' },
    { code: '+44', country: "Buyuk Britaniya", mask: '9999 999999' },
];

export default function CountryPicker({ selectedCode, onSelect, visible, onClose }) {
    const { theme } = useTheme();

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <View style={[styles.modalContent, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                    <FlatList
                        data={COUNTRIES}
                        keyExtractor={(item) => item.code}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[styles.item, { borderBottomColor: theme.border }]}
                                onPress={() => onSelect(item)}
                            >
                                <Text style={[styles.code, { color: theme.text }]}>{item.code}</Text>
                                <Text style={[styles.country, { color: theme.secondaryText }]}>{item.country}</Text>
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '80%',
        borderRadius: 12,
        borderWidth: 1,
        paddingVertical: 8,
        maxHeight: 300,
    },
    item: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
    },
    code: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    country: {
        fontSize: 14,
    },
});
