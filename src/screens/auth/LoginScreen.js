// src/screens/auth/Login.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Image,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { setLoggedIn } from '../../context/slice/authSlice';
import { addToCart } from '../../context/slice/cartSlice';
import Icon from 'react-native-vector-icons/Ionicons';
import Color from '../../constants/colors';

const VALID_EMAILS = ['test@zignuts.com', 'practical@zignuts.com'];
const VALID_PASSWORD = '123456';

// simple email regex
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const Login = ({ navigation, route }) => {
  const params = route.params || {};
  const dispatch = useDispatch();

  // prefill for convenience (you had these earlier)
  const [email, setEmail] = useState('practical@zignuts.com');
  const [password, setPassword] = useState('123456');

  // inline validation messages
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef(null);

  useEffect(() => {
    // clear field errors when user types
    setEmailError('');
    setPasswordError('');
  }, [email, password]);

  // called when user presses Login
  const handleLoginPress = () => {
    // reset errors
    setEmailError('');
    setPasswordError('');

    const rawEmail = (email || '').trim().toLowerCase();

    // 1) Validate email format
    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      setEmailError('Enter a valid email');
      return;
    }

    // 2) Check if email exists
    const emailExists = VALID_EMAILS.includes(rawEmail);
    if (!emailExists) {
      setEmailError('User does not exist');
      return;
    }

    // 3) Email exists — check password
    if (password !== VALID_PASSWORD) {
      // show password-specific inline error
      setPasswordError('Password is incorrect');
      return;
    }

    // 4) All good — perform login
    setSubmitting(true);

    // simulate async auth (replace with real API call)
    setTimeout(() => {
      setSubmitting(false);
      const user = { id: 1, name: 'Zignuts User', email: rawEmail };
      dispatch(setLoggedIn({ isLoggedIn: true, user }));

      // handle pending add-to-cart if present
      if (params.returnAction === 'ADD_TO_CART' && params.returnPayload?.product) {
        try {
          const prod = params.returnPayload.product;
          const qty = params.returnPayload.qty ?? prod?.qty ?? 1;
          dispatch(addToCart({ ...prod, qty }));
          navigation.goBack();
          navigation.navigate('Cart');
          return;
        } catch (err) {
          console.error('Error performing pending add-to-cart after login:', err);
        }
      }

      // default: close modal/screen
      navigation.goBack();
    }, 350);
  };

  const handleCancel = () => {
    // simply close login modal/screen, do not perform pending action
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
          {/* Logo / header */}
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <Icon name="cart-outline" size={36} color={Color.bgWhite} />
            </View>
            <Text style={styles.appName}>Zignuts Shop</Text>
            <Text style={styles.appTag}>Sign in to continue</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {/* Email */}
            <View style={styles.inputRow}>
              <Icon name="mail-outline" size={20} color={Color.Grey} style={styles.inputIcon} />
              <TextInput
                placeholder="Email"
                placeholderTextColor={Color.textLight}
                value={email}
                onChangeText={(t) => setEmail(t)}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
                editable={!submitting}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>
            {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

            {/* Password */}
            <View style={[styles.inputRow, { marginTop: 12 }]}>
              <Icon name="lock-closed-outline" size={20} color={Color.Grey} style={styles.inputIcon} />
              <TextInput
                ref={passwordRef}
                placeholder="Password"
                placeholderTextColor={Color.textLight}
                value={password}
                onChangeText={(t) => setPassword(t)}
                secureTextEntry
                style={styles.input}
                editable={!submitting}
                returnKeyType="done"
                onSubmitEditing={handleLoginPress}
              />
            </View>
            {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}

            {/* Actions */}
            <TouchableOpacity
              onPress={handleLoginPress}
              activeOpacity={0.85}
              style={[styles.primaryBtn, submitting && styles.btnDisabled]}
              disabled={submitting}
            >
              <Text style={styles.primaryBtnText}>{submitting ? 'Signing in...' : 'Login'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCancel}
              activeOpacity={0.85}
              style={styles.ghostBtn}
              disabled={submitting}
            >
              <Text style={styles.ghostBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Use following test accounts:</Text>
            <Text style={styles.footerHint}>test@zignuts.com / practical@zignuts.com</Text>
            <Text style={styles.footerHint}>password: 123456</Text>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

export default Login;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Color.bgMain },
  container: { flex: 1, padding: 20, justifyContent: 'center' },

  logoWrap: { alignItems: 'center', marginBottom: 18 },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 10,
    backgroundColor: Color.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    marginBottom: 12,
  },
  appName: { fontSize: 20, fontWeight: '800', color: Color.textDark },
  appTag: { fontSize: 13, color: Color.textLight, marginTop: 4 },

  card: {
    backgroundColor: Color.bgWhite,
    borderRadius: 12,
    padding: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Color.borderGrey,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 14 : 8,
    backgroundColor: '#fff',
  },
  inputIcon: { marginRight: 8, opacity: 0.7 },
  input: { flex: 1, fontSize: 15, color: Color.textDark },

  errorText: { color: Color.textDanger, marginTop: 6, fontSize: 13 },

  primaryBtn: {
    marginTop: 18,
    backgroundColor: Color.bgPrimary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: Color.textWhite, fontWeight: '800', fontSize: 16 },

  btnDisabled: { opacity: 0.75 },

  ghostBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Color.borderGrey,
    backgroundColor: Color.bgWhite,
  },
  ghostBtnText: { color: Color.textDark, fontWeight: '700' },

  footer: { alignItems: 'center', marginTop: 18 },
  footerText: { color: Color.textDark, fontWeight: '600' },
  footerHint: { color: Color.textLight, marginTop: 4 },
});
