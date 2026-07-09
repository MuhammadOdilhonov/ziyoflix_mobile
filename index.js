/**
 * Bare React Native kirish nuqtasi (Expo'siz).
 * registerRootComponent o'rniga AppRegistry ishlatiladi.
 */
import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
