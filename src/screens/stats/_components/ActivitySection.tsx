/* eslint-disable react/no-unstable-nested-components */
import { FlatList, StyleSheet, View } from 'react-native';
import React from 'react';
import ActivityCard from '@/components/card/ActivityCard';
import SectionWrapper from '@/components/common/SectionWrapper';
import { useNavigation } from '@react-navigation/native';

const ActivitySection = () => {
    const activities = Array.from({ length: 8 });
        const navigation = useNavigation<any>();

    return (
        <SectionWrapper title="Recent Activities" style={styles.wrapper}>
            <FlatList
                style={styles.flatList}
                showsVerticalScrollIndicator={false}
                data={activities}
                renderItem={({ }) => (
                    <ActivityCard
                        date="Oct 15"
                        activity="Evening Run"
                        distance="5.20 km"
                        duration="28:12 min"
                        pace="5:25 /km"
                        onPress={() => navigation.navigate('Activity')}
                    />
                )}
                keyExtractor={(_, index) => `activity-${index}`}
                contentContainerStyle={styles.listContent}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                scrollEnabled={true}
            />
        </SectionWrapper>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },

    flatList: {
        flex: 1,
    },

    listContent: {
        paddingTop: 12,
        paddingBottom: 100,
    },

    separator: {
        height: 12,
    },
});

export default ActivitySection;