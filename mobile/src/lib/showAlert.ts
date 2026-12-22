import { Alert, Platform, type AlertButton } from 'react-native';

// React Native Web's Alert implementation does not display a dialog or run callbacks.
export function showAlert(title: string, message: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') return Alert.alert(title, message, buttons);
  const text = `${title}\n\n${message}`;
  const action = buttons?.find(button => button.style !== 'cancel');
  if (!action) return window.alert(text);
  if (window.confirm(text)) action.onPress?.();
}
