// src/screens/ProductList.js
import React, { useEffect, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Button,
  ScrollView,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';

import handleCall from '../../server/handelCall';
import Color from '../../constants/colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { setLoggedIn } from '../../context/slice/authSlice'; // adjust if your action name/path differs

const { width } = Dimensions.get('window');

const SkeletonCard = () => (
  <View style={styles.card}>
    <View style={styles.skelImage} />
    <View style={{ flex: 1, paddingLeft: 10 }}>
      <View style={styles.skelLineShort} />
      <View style={styles.skelLineLong} />
      <View style={styles.skelPrice} />
    </View>
  </View>
);

export default function ProductList() {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const cartCount = useSelector((s) => s.cart.items?.length ?? 0);
  const isLoggedIn = useSelector((s) => s.auth?.isLoggedIn);

  const [products, setProducts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  // logout modal
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const resp = await handleCall({
        url: 'https://fakestoreapi.com/products',
        method: 'GET',
        data: {},
        authToken: null,
      });

      console.log('resp', resp);

      if (resp && Array.isArray(resp)) {
        setProducts(resp);
      } else {
        setErrorMsg('Unable to load products');
      }
    } catch (err) {
      console.warn('Product API error:', err);
      setErrorMsg('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleAuthIconPress = () => {
    if (isLoggedIn) {
      // show confirmation
      setShowLogoutConfirm(true);
    } else {
      // navigate to login
      navigation.navigate('LoginModal');
    }
  };

  const confirmLogout = () => {
    // perform logout — update auth slice
    dispatch(setLoggedIn({ isLoggedIn: false, user: null }));
    setShowLogoutConfirm(false);
    // Navigate to login screen/modal after logout
    navigation.navigate('LoginModal');
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate('ProductDetail', {
          product: item,
          title: item.title,
        })
      }
      activeOpacity={0.85}
    >
      <Image source={{ uri: item.image }} style={styles.image} resizeMode="contain" />
      <View style={{ flex: 1, paddingLeft: 12 }}>
        <Text numberOfLines={2} style={styles.title}>
          {item.title}
        </Text>
        <Text numberOfLines={2} style={styles.desc}>
          {item.category}
        </Text>
        <Text style={styles.price}>₹{Number(item.price).toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderSkeleton = () => (
    <ScrollView contentContainerStyle={{ padding: 10 }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonCard key={`sk-${i}`} />
      ))}
    </ScrollView>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Color.bgMain }}>
      {/* Header (matches ProductDetail style) */}
      <View style={styles.header}>
        {/* auth icon on left */}
        <TouchableOpacity onPress={handleAuthIconPress} style={styles.headerIconBtn}>
          <Icon name={isLoggedIn ? 'log-out-outline' : 'log-in-outline'} size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Products</Text>

        <TouchableOpacity onPress={() => navigation.navigate('Cart')} style={styles.headerIconBtn}>
          <Icon name="cart-outline" size={24} color="#fff" />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.badgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        // skeleton
        renderSkeleton()
      ) : errorMsg ? (
        <View style={styles.center}>
          <Text style={{ marginBottom: 10 }}>{errorMsg}</Text>
          <Button title="Retry" onPress={loadProducts} />
        </View>
      ) : (
        <View style={{ flex: 1, padding: 10 }}>
          <FlatList
            data={products}
            keyExtractor={(i) => String(i.id)}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        </View>
      )}

      {/* Logout Confirmation Modal */}
      <Modal visible={showLogoutConfirm} transparent animationType="fade" onRequestClose={() => setShowLogoutConfirm(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Are you sure you want to logout?</Text>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowLogoutConfirm(false)} style={[styles.modalBtn, styles.cancelBtn]}>
                <Text style={styles.cancelTxt}>Cancel</Text>
              </Pressable>

              <Pressable onPress={confirmLogout} style={[styles.modalBtn, styles.logoutBtn]}>
                <Text style={styles.logoutTxt}>Logout</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Color.bgPrimary,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  headerIconBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: Color.textWhite,
    fontSize: 18,
    fontWeight: '700',
  },
  cartBadge: {
    position: 'absolute',
    right: -6,
    top: -6,
    backgroundColor: 'red',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  card: {
    flexDirection: 'row',
    padding: 12,
    borderWidth: 1,
    borderColor: Color.borderGrey,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: Color.bgWhite,
    alignItems: 'center',
  },
  image: { width: 80, height: 80, borderRadius: 8, backgroundColor: '#fff' },
  title: { fontSize: 15, fontWeight: '700', color: Color.textDark, marginBottom: 6 },
  desc: { fontSize: 13, color: Color.Grey },
  price: { marginTop: 8, fontWeight: '800', color: Color.textBlack },

  /* skeleton */
  skelImage: {
    width: 80,
    height: 80,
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
    marginBottom: 8,
  },
  skelPrice: {
    width: 60,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginTop: 6,
  },

  /* Logout modal */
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
  logoutBtn: { backgroundColor: Color.bgPrimary },
  cancelTxt: { color: '#333', fontWeight: '600' },
  logoutTxt: { color: '#fff', fontWeight: '600' },
});
