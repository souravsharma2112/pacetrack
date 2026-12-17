import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TabNavigator from './TabNavigator';
import ActivityScreen from '@/screens/activity/ActivityScreen';
import CaptureMomentScreen from '@/screens/moment/CaptureMomentScreen';

export type RootStackParamList = {
  Main: undefined;
  Activity: { workoutId?: string } | undefined;
  CaptureMoment: { workoutId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStack() {
  return (
    <Stack.Navigator
      initialRouteName="Main"
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: 'transparent',
        },
      }}
    >
      <Stack.Screen name="Main" component={TabNavigator} />
      <Stack.Screen name="Activity" component={ActivityScreen} />
      <Stack.Screen name="CaptureMoment" component={CaptureMomentScreen} />
    </Stack.Navigator>
  );
}
