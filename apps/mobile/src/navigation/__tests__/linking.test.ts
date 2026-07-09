import { getStateFromPath } from "@react-navigation/native";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("expo-linking", () => ({
  createURL: (path: string) => `karma://${path.replace(/^\//, "")}`,
}));
jest.mock("react-native-webview", () => ({
  WebView: "WebView",
}));

import { linking } from "../../../App";

describe("linking configuration", () => {
  it("maps issue deep links to the issue details route", () => {
    const state = getStateFromPath("issues/42", linking.config);

    expect(state).toEqual({
      routes: [
        {
          name: "IssueDetails",
          params: { issueId: "42" },
          path: "issues/42",
        },
      ],
    });
  });

  it("maps constituency deep links to the constituency details route", () => {
    const state = getStateFromPath("constituencies/7", linking.config);

    expect(state).toEqual({
      routes: [
        {
          name: "ConstituencyDetails",
          params: { constituencyId: "7" },
          path: "constituencies/7",
        },
      ],
    });
  });

  it("maps root path to the home tab", () => {
    const state = getStateFromPath("", linking.config);

    expect(state).toEqual({
      routes: [
        {
          name: "Main",
          state: {
            routes: [
              {
                name: "Home",
                path: "",
              },
            ],
          },
        },
      ],
    });
  });
});
