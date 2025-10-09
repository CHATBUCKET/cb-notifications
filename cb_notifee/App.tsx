import * as React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {connectSocket} from './src/socket';
import ChatScreen from './src/chats/ChatScreen';
import HomeScreen from './src/home/HomeScreen';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {View} from 'react-native';
import useFCMSetup from './src/useFCMSetup';
import FlatDetector from './src/components/FlatDetector';

const Stack = createNativeStackNavigator();

export default function App() {
  useFCMSetup();
  React.useEffect(() => {
    const connect = async () => {
      await connectSocket();
    };
    connect();
  }, []);
  return (
    <GestureHandlerRootView style={{flex: 1}}>
    <FlatDetector/>
      <SafeAreaProvider>
        <RootContainer />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const RootContainer = () => {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{headerShown: false}}>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
};
