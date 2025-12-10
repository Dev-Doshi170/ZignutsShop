


import React, { useEffect } from 'react';
import AppNavigator from './src/router/AppNavigator';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/context/store';
import SplashScreen from 'react-native-splash-screen';

function App() {

  useEffect(() => {
    // Simply hide splash screen, no permissions required
    SplashScreen.hide();
  }, []);

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <AppNavigator />
      </PersistGate>
    </Provider>
  );
}

export default App;
