import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './lib/auth';
import { colors } from './lib/theme';

import ReadScreen from './screens/ReadScreen';
import SearchScreen from './screens/SearchScreen';
import TorahScreen from './screens/TorahScreen';
import LibraryScreen from './screens/LibraryScreen';
import CalendarScreen from './screens/CalendarScreen';
import SourcesScreen from './screens/SourcesScreen';
import NotesScreen from './screens/NotesScreen';
import BookmarksScreen from './screens/BookmarksScreen';
import AccountScreen from './screens/AccountScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// A tab-bar emoji icon (keeps the app icon-library-free).
const tabIcon = (emoji) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

// The "More" tab is a stack: a menu that pushes Calendar / Sources / Notes / Bookmarks.
function LibraryStack() {
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: colors.primary }}>
      <Stack.Screen name="LibraryMenu" component={LibraryScreen} options={{ title: '더보기 / More' }} />
      <Stack.Screen name="Calendar" component={CalendarScreen} options={{ title: '유대력 / Calendar' }} />
      <Stack.Screen name="Sources" component={SourcesScreen} options={{ title: '고대 문헌 / Sources' }} />
      <Stack.Screen name="Notes" component={NotesScreen} options={{ title: '노트 / Notes' }} />
      <Stack.Screen name="Bookmarks" component={BookmarksScreen} options={{ title: '북마크 / Bookmarks' }} />
    </Stack.Navigator>
  );
}

function Tabs() {
  const { me } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerTintColor: colors.primaryDark,
      }}
    >
      <Tab.Screen name="Read" component={ReadScreen} options={{ title: '읽기', tabBarIcon: tabIcon('📖') }} />
      <Tab.Screen name="Search" component={SearchScreen} options={{ title: '검색', tabBarIcon: tabIcon('🔍') }} />
      <Tab.Screen name="Torah" component={TorahScreen} options={{ title: '토라', tabBarIcon: tabIcon('🕎') }} />
      <Tab.Screen name="Library" component={LibraryStack} options={{ headerShown: false, title: '더보기', tabBarIcon: tabIcon('☰') }} />
      <Tab.Screen name="Account" component={AccountScreen}
                  options={{ title: me ? '계정' : '로그인', tabBarIcon: tabIcon(me ? '👤' : '🔑') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready } = useAuth();
  if (!ready) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator /></View>;
  }
  return (
    <NavigationContainer>
      <Tabs />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
