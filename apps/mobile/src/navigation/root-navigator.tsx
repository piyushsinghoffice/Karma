import { NavigatorScreenParams } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ChartColumn, Map, MessageCircle, UserRound } from "lucide-react-native";

import { colors } from "@/theme";
import { ConstituencyDetailsScreen } from "@/screens/constituency-details-screen";
import { ChangePasswordScreen } from "@/screens/change-password-screen";
import { ForgotPasswordScreen } from "@/screens/forgot-password-screen";
import { HomeScreen } from "@/screens/home-screen";
import { InsightsScreen } from "@/screens/insights-screen";
import { IssueDetailsScreen } from "@/screens/issue-details-screen";
import { LoginScreen } from "@/screens/login-screen";
import { NotificationsScreen } from "@/screens/notifications-screen";
import { ProfileScreen } from "@/screens/profile-screen";
import { ReportIssueScreen } from "@/screens/report-issue-screen";
import { RepresentativeDetailsScreen } from "@/screens/representative-details-screen";
import { MapScreen } from "@/screens/map-screen";
import { SignupScreen } from "@/screens/signup-screen";
import { SplashScreen } from "@/screens/splash-screen";
import { ResetPasswordConfirmScreen } from "@/screens/reset-password-confirm-screen";

export type MainTabParamList = {
  Chat: undefined;
  Insights: undefined;
  Map: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  ChangePassword: undefined;
  ResetPasswordConfirm: { uid: string; token: string };
  Main: NavigatorScreenParams<MainTabParamList>;
  Report: undefined;
  IssueDetails: { issueId: number };
  Notifications: undefined;
  RepresentativeDetails: { representativeId: number };
  ConstituencyDetails: { constituencyId: number };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.civic,
        tabBarInactiveTintColor: colors.slate500,
        tabBarStyle: {
          height: 84,
          paddingTop: 10,
          paddingBottom: 14,
        },
        tabBarItemStyle: {
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          marginTop: 2,
          marginBottom: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const iconProps = { color, size: size ?? 20, strokeWidth: 2 };
          switch (route.name) {
            case "Chat":
              return <MessageCircle {...iconProps} />;
            case "Insights":
              return <ChartColumn {...iconProps} />;
            case "Map":
              return <Map {...iconProps} />;
            case "Profile":
              return <UserRound {...iconProps} />;
            default:
              return <MessageCircle {...iconProps} />;
          }
        },
      })}
    >
      <Tabs.Screen name="Chat" component={HomeScreen} />
      <Tabs.Screen name="Insights" component={InsightsScreen} />
      <Tabs.Screen name="Map" component={MapScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="ResetPasswordConfirm" component={ResetPasswordConfirmScreen} />
      <Stack.Screen name="Report" component={ReportIssueScreen} />
      <Stack.Screen name="IssueDetails" component={IssueDetailsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="RepresentativeDetails" component={RepresentativeDetailsScreen} />
      <Stack.Screen name="ConstituencyDetails" component={ConstituencyDetailsScreen} />
    </Stack.Navigator>
  );
}
