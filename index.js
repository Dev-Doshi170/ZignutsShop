// import {AppRegistry} from 'react-native';
// import App from './App';
// import {name as appName} from './app.json';


// AppRegistry.registerComponent(appName, () => App);

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);

// Register the background task
AppRegistry.registerHeadlessTask('HelloTask', () => async () => {
  console.log('Hello world from background (Headless JS)');
});