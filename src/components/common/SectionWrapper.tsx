import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import React from 'react'

const SectionWrapper = ({
    title,
    children,
    style,
}: {
    title: string;
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
}) => {
    return (
        <View style={[styles.section, style]}>
            {/* Header Row */}
            <View style={styles.headerRow}>
                <Text style={styles.sectionTitle}>{title}</Text>
            </View>
            {children}
        </View>
    )
}

export default SectionWrapper

const styles = StyleSheet.create({
    section: {
        width: '100%',
        paddingHorizontal: 16,
        paddingTop: 20,
    },

    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },

    sectionTitle: {
        color: '#F8FAFC',
        fontSize: 20,
        fontWeight: '700',
        letterSpacing: 0.2,
    },

})