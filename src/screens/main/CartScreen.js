// src/screens/main/CartScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Alert,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { removeFromCart, clearCart } from '../../context/slice/cartSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcon from 'react-native-vector-icons/MaterialIcons';
import Color from '../../constants/colors';

const { width } = Dimensions.get('window');

/* ---------- Simple skeleton row component ---------- */
const SkeletonRow = () => (
  <View style={styles.row}>
    <View style={styles.skelImage} />
    <View style={{ flex: 1, paddingLeft: 12 }}>
      <View style={styles.skelLineShort} />
      <View style={styles.skelLineLong} />
    </View>
    <View style={{ width: 80, alignItems: 'flex-end' }}>
      <View style={styles.skelPrice} />
    </View>
  </View>
);

export default function CartScreen({ navigation }) {
  const cart = useSelector((s) => s.cart.items ?? []);
  const isLoggedIn = useSelector((s) => s.auth?.isLoggedIn);
  const cartCount = cart.length;
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(true); // for skeleton
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [placing, setPlacing] = useState(false);

  const total = cart.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);

  // show skeleton briefly for nicer UX (you can remove or change delay)
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  // Save order to AsyncStorage (append)
  const saveOrderToStorage = async (order) => {
    try {
      const raw = await AsyncStorage.getItem('orders');
      const existing = raw ? JSON.parse(raw) : [];
      const updated = [order, ...existing];
      await AsyncStorage.setItem('orders', JSON.stringify(updated));
      return true;
    } catch (e) {
      console.warn('Save order failed', e);
      return false;
    }
  };

  const onPlaceOrder = async () => {
    if (!isLoggedIn) {
      setShowLoginPrompt(true);
      return;
    }

    if (!cart.length) {
      Alert.alert('Cart empty', 'Add items to place an order.');
      return;
    }

    const order = {
      id: 'ord_' + Date.now(),
      date: new Date().toISOString(),
      items: cart,
      total,
    };

    setPlacing(true);

    const ok = await saveOrderToStorage(order);
    setPlacing(false);

    if (ok) {
      dispatch(clearCart());
      // navigate to Orders history - ensure this screen exists in navigator
      navigation.navigate('Orders');
      Alert.alert('Order placed', 'Your order has been placed successfully.');
    } else {
      Alert.alert('Order failed', 'Unable to save your order. Please try again.');
    }
  };

  const onModalLogin = () => {
    setShowLoginPrompt(false);
    navigation.navigate('LoginModal', {
      returnAction: 'PLACE_ORDER',
    });
  };

  const onModalCancel = () => setShowLoginPrompt(false);

  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <Image source={{ uri: item.image }} style={styles.image} resizeMode="contain" />

      <View style={{ flex: 1, paddingLeft: 12 }}>
        <Text numberOfLines={2} style={styles.title}>
          {item.title}
        </Text>
        <Text style={styles.meta}>Qty: {item.qty ?? 1}</Text>
        <Text style={styles.meta}>Price: ₹{item.price?.toFixed(2)}</Text>
      </View>

      <View style={{ width: 90, alignItems: 'flex-end' }}>
        <Text style={styles.lineTotal}>₹{((item.price || 0) * (item.qty || 1)).toFixed(2)}</Text>

        <TouchableOpacity
          onPress={() => dispatch(removeFromCart(item.id))}
          style={{ marginTop: 10 }}
        >
          <Text style={{ color: Color.textDanger, fontWeight: '700' }}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Color.bgMain }}>
      {/* ---------- Header (same style as ProductDetail/ProductList) ---------- */}
      <View style={styles.header}>
        {/* Back */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIconBtn}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>


        {/* Title */}
        <Text style={styles.headerTitle}>My Cart</Text>

        {/* Cart icon (left) */}
        <TouchableOpacity onPress={() => {}} style={styles.headerIconBtn}>
          <Icon name="cart-outline" size={24} color="#fff" />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.badgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* ---------- Content ---------- */}
      {loading ? (
        // skeleton
        <ScrollView contentContainerStyle={{ padding: 12 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonRow key={`s-${i}`} />
          ))}
        </ScrollView>
      ) : cart.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ color: Color.textDark, fontSize: 16 }}>Your cart is empty.</Text>
          <Text style={{ color: Color.textLight, marginTop: 8 }}>Browse products and add items.</Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            data={cart}
            keyExtractor={(i) => String(i.id)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 12, paddingBottom: 120 }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          />

          {/* Summary & Place Order */}
          <View style={styles.summaryWrap}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>Total</Text>
              <Text style={styles.summaryTotal}>₹{total.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.placeBtn, placing && { opacity: 0.7 }]}
              onPress={onPlaceOrder}
              disabled={placing}
            >
              <Text style={styles.placeBtnText}>{placing ? 'Placing...' : 'Place Order'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* LOGIN PROMPT */}
      <Modal visible={showLoginPrompt} transparent animationType="fade" onRequestClose={() => setShowLoginPrompt(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>You need to login to continue</Text>

            <View style={styles.modalActions}>
              <Pressable onPress={onModalCancel} style={[styles.modalBtn, styles.cancelBtn]}>
                <Text style={styles.cancelTxt}>Cancel</Text>
              </Pressable>

              <Pressable onPress={onModalLogin} style={[styles.modalBtn, styles.loginBtn]}>
                <Text style={styles.loginTxt}>Login</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------------------- STYLES ------------------- */
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Color.bgPrimary,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  headerIconBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    color: Color.textWhite,
    fontWeight: '700',
    textAlign: 'center',
  },
  cartBadge: {
    position: 'absolute',
    right: -6,
    top: -6,
    backgroundColor: Color.textDanger,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: Color.bgWhite,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  image: { width: 70, height: 70, borderRadius: 8, backgroundColor: '#fff' },
  title: { fontSize: 14, fontWeight: '700', color: Color.textDark },
  meta: { fontSize: 13, color: Color.Grey, marginTop: 6 },
  lineTotal: { fontSize: 15, fontWeight: '800', color: Color.textBlack },

  /* summary */
  summaryWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: Color.bgWhite,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
  },
  summaryLabel: { color: Color.textLight, fontSize: 14 },
  summaryTotal: { fontSize: 20, fontWeight: '800', color: Color.textDark, marginTop: 2 },

  placeBtn: {
    backgroundColor: Color.bgPrimary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  placeBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  /* skeleton */
  skelImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  skelLineShort: {
    width: '50%',
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginBottom: 8,
  },
  skelLineLong: {
    width: '80%',
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
  },
  skelPrice: {
    width: 60,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
  },

  /* modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    elevation: 6,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginLeft: 8,
  },
  cancelBtn: { backgroundColor: '#f0f0f0' },
  loginBtn: { backgroundColor: Color.bgPrimary },
  cancelTxt: { color: '#333', fontWeight: '600' },
  loginTxt: { color: '#fff', fontWeight: '600' },
});
