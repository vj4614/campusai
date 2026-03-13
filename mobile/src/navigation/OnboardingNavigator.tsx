import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import TimetableUploadScreen from '../screens/onboarding/TimetableUploadScreen';
import SubjectConfirmScreen from '../screens/onboarding/SubjectConfirmScreen';

const Stack = createStackNavigator();

export default function OnboardingNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TimetableUpload" component={TimetableUploadScreen} />
      <Stack.Screen name="SubjectConfirm" component={SubjectConfirmScreen} />
    </Stack.Navigator>
  );
}
