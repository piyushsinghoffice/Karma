import { LinkingOptions, NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import { StatusBar } from "expo-status-bar";

import { RootNavigator, type RootStackParamList } from "./src/navigation/root-navigator";

const queryClient = new QueryClient();
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL("/"), "karma://"],
  config: {
    screens: {
      Splash: "splash",
      Main: {
        screens: {
          Home: "",
          Insights: "insights",
          Map: "map",
          Profile: "profile",
        },
      },
      Login: "login",
      Signup: "signup",
      ForgotPassword: "forgot-password",
      ChangePassword: "change-password",
      ResetPasswordConfirm: "reset-password/:uid/:token",
      Report: "report",
      Notifications: "notifications",
      IssueDetails: "issues/:issueId",
      RepresentativeDetails: "representatives/:representativeId",
      ConstituencyDetails: "constituencies/:constituencyId",
    },
  },
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer linking={linking}>
        <StatusBar style="dark" />
        <RootNavigator />
      </NavigationContainer>
    </QueryClientProvider>
  );
}
