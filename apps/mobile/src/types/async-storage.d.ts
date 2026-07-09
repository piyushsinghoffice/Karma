declare module "@react-native-async-storage/async-storage" {
  type AsyncStorageStatic = {
    getItem: (key: string) => Promise<string | null>;
    setItem: (key: string, value: string) => Promise<void>;
    removeItem: (key: string) => Promise<void>;
    clear: () => Promise<void>;
  };

  const AsyncStorage: AsyncStorageStatic;
  export default AsyncStorage;
}
