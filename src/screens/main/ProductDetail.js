// src/screens/ProductDetail.js
import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  SafeAreaView,
  Dimensions,
  Share,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { addToCart } from '../../context/slice/cartSlice';

import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcon from 'react-native-vector-icons/MaterialIcons';
import Color from '../../constants/colors';

const { width } = Dimensions.get('window');

/* ---------------- SKELETON COMPONENT ---------------- */
const Skeleton = ({ width: w, height: h, style }) => (
  <View
    style={[
      {
        width: w,
        height: h,
        backgroundColor: '#E5E7EB',
        borderRadius: 8,
        marginVertical: 6,
      },
      style,
    ]}
  />
);

const ProductDetail = ({ route }) => {
  const { product } = route.params || {};
  const isLoggedIn = useSelector((state) => state.auth?.isLoggedIn);
  const cartCount = useSelector((state) => state.cart.items?.length ?? 0);

  const dispatch = useDispatch();
  const navigation = useNavigation();

  const [qty, setQty] = useState(1);
  const [fav, setFav] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [showImageZoom, setShowImageZoom] = useState(false);

  const [loading, setLoading] = useState(true);
  const [addedMsg, setAddedMsg] = useState(false); // <-- NEW

  // Skeleton delay
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  const price = product?.price ?? 0;

  const ratingValue = product?.rating?.rate ?? 0;
  const ratingCount = product?.rating?.count ?? 0;

  const total = useMemo(() => price * qty, [price, qty]);

  /* ---------------- ACTIONS ---------------- */

  const increaseQty = () => setQty((q) => q + 1);
  const decreaseQty = () => setQty((q) => Math.max(1, q - 1));

  const handleAddToCartWhenLogged = () => {
    try {
      dispatch(addToCart({ ...product, qty }));

      // show small inline confirmation (no alert/toast)
      setAddedMsg(true);
      setTimeout(() => setAddedMsg(false), 1500);
    } catch (err) {
      console.log('Add to cart error:', err);
    }
  };

  const handleAddToCart = () => {
    if (isLoggedIn) return handleAddToCartWhenLogged();
    setShowLoginPrompt(true);
  };

  const handleBuyNow = () => {
    if (!isLoggedIn) {
      setShowLoginPrompt(true);
      return;
    }
    handleAddToCartWhenLogged();
    navigation.navigate('Cart');
  };

  const onModalLogin = () => {
    setShowLoginPrompt(false);
    navigation.navigate('LoginModal', {
      returnAction: 'ADD_TO_CART',
      returnPayload: { product, qty },
    });
  };

  const onModalCancel = () => setShowLoginPrompt(false);

  const onShare = async () => {
    try {
      await Share.share({
        message: `${product.title}\n₹${price}\n\n${product.description}`,
      });
    } catch (e) {
      console.warn('Share failed', e);
    }
  };

  const onToggleFav = () => setFav((f) => !f);

  if (!product) {
    return (
      <SafeAreaView style={styles.center}>
        <Text>Product not found.</Text>
      </SafeAreaView>
    );
  }

  /* ---------------------- UI ---------------------- */

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Color.bgWhite }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIconBtn}>
          <Icon name="arrow-back" size={26} color="#fff" />
        </TouchableOpacity>


        <Text style={styles.headerTitle} numberOfLines={1}>
          {loading ? '' : product.title}
        </Text>

        <TouchableOpacity onPress={() => navigation.navigate('Cart')} style={styles.headerIconBtn}>
          <Icon name="cart-outline" size={26} color="#fff" />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.badgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
       
      </View>

      {/* CONTENT */}
      {loading ? (
        <ScrollView style={{ padding: 20 }}>
          <Skeleton width="100%" height={300} style={{ borderRadius: 12 }} />
          <Skeleton width="70%" height={25} />
          <Skeleton width="50%" height={22} />
          <Skeleton width="90%" height={15} />
          <Skeleton width="80%" height={15} />
          <Skeleton width="60%" height={15} />
          <Skeleton width="50%" height={50} style={{ marginTop: 20 }} />
          <Skeleton width="100%" height={80} style={{ marginTop: 30 }} />
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
          {/* PRODUCT IMAGE */}
          <View style={styles.imageWrap}>
            <TouchableOpacity onPress={() => setShowImageZoom(true)}>
              <Image source={{ uri: product.image }} style={styles.productImage} resizeMode="contain" />
            </TouchableOpacity>
          </View>

          {/* INFO */}
          <View style={styles.infoWrap}>
            <Text style={styles.title}>{product.title}</Text>

            <View style={styles.rowBetween}>
              <Text style={styles.price}>₹{price.toFixed(2)}</Text>

              <View style={styles.ratingBox}>
                <Text style={styles.ratingText}>{ratingValue.toFixed(1)}</Text>
                <Icon name="star" size={16} color="#FFD700" />
                <Text style={styles.ratingCount}>({ratingCount})</Text>
              </View>
            </View>

            <Text style={styles.shortDesc}>{product.description}</Text>

            {/* QUANTITY */}
            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>Quantity</Text>

              <View style={styles.qtyControl}>
                <TouchableOpacity onPress={decreaseQty} style={styles.qtyBtn}>
                  <MaterialIcon name="remove" size={20} />
                </TouchableOpacity>

                <View style={styles.qtyBox}>
                  <Text style={styles.qtyNum}>{qty}</Text>
                </View>

                <TouchableOpacity onPress={increaseQty} style={styles.qtyBtn}>
                  <MaterialIcon name="add" size={20} />
                </TouchableOpacity>
              </View>

              <Text style={styles.totalText}>₹{total.toFixed(2)}</Text>
            </View>

            <Text style={styles.sectionTitle}>Product Details</Text>
            <Text style={styles.longDesc}>{product.description}</Text>
          </View>
        </ScrollView>
      )}

      {/* BOTTOM BAR */}
      {!loading && (
        <View style={styles.bottomBar}>
          <View style={{ flex: 1 }}>
            <TouchableOpacity onPress={handleAddToCart} style={styles.cartBtn}>
              <Text style={styles.cartBtnText}>Add to Cart</Text>
            </TouchableOpacity>

            {/* ---- Inline confirmation (non-intrusive) ---- */}
            {addedMsg && (
              <View style={styles.addedWrap}>
                <Icon name="checkmark-circle" size={18} color={Color.textSuccess} />
                <Text style={styles.addedText}>Added to cart</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* LOGIN MODAL */}
      <Modal visible={showLoginPrompt} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>You need to login to continue</Text>

            <View style={styles.modalBtns}>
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

      {/* ZOOM IMAGE */}
      <Modal visible={showImageZoom} transparent animationType="fade">
        <View style={styles.zoomOverlay}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowImageZoom(false)}>
            <Image source={{ uri: product.image }} style={styles.zoomImage} resizeMode="contain" />
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ProductDetail;

/* ---------------------- STYLES ---------------------- */
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Color.bgPrimary,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  headerIconBtn: {
    padding: 6,
    marginRight: 10,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    color: Color.textWhite,
    fontWeight: '700',
  },
  cartBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    backgroundColor: 'red',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  imageWrap: {
    width: '100%',
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    paddingVertical: 20,
  },
  productImage: {
    width: width * 0.9,
    height: width * 0.9,
  },

  infoWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 10,
    color: Color.textDark,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 22,
    fontWeight: '800',
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Color.bgPrimary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  ratingText: {
    color: '#fff',
    fontWeight: '700',
    marginRight: 4,
  },
  ratingCount: {
    color: '#fff',
    marginLeft: 4,
    fontSize: 12,
  },
  shortDesc: {
    fontSize: 14,
    marginTop: 10,
    color: Color.textDark,
  },

  qtyRow: {
    flexDirection: 'row',
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyBtn: {
    padding: 8,
    backgroundColor: '#e5e5e5',
    borderRadius: 6,
  },
  qtyBox: {
    marginHorizontal: 12,
  },
  qtyNum: {
    fontSize: 18,
    fontWeight: '700',
  },
  totalText: {
    fontSize: 16,
    fontWeight: '700',
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 6,
  },
  longDesc: {
    fontSize: 15,
    color: Color.textDark,
    lineHeight: 20,
  },

  bottomBar: {
    flexDirection: 'row',
    padding: 10,
    borderTopWidth: 1,
    borderColor: '#eee',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  cartBtn: {
    backgroundColor: '#fbbf24',
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 12,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  cartBtnText: {
    textAlign: 'center',
    color: '#000',
    fontWeight: '700',
    fontSize: 16,
  },
  buyBtn: {
    backgroundColor: Color.bgPrimary,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
  },
  buyBtnText: {
    textAlign: 'center',
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },

  /* inline added confirmation */
  addedWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  addedText: {
    marginLeft: 8,
    color: Color.textSuccess,
    fontSize: 14,
    fontWeight: '700',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '90%',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    marginLeft: 10,
  },
  cancelBtn: { backgroundColor: '#eee' },
  loginBtn: { backgroundColor: Color.bgPrimary },
  cancelTxt: { fontWeight: '600', color: '#333' },
  loginTxt: { fontWeight: '700', color: '#fff' },

  zoomOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoomImage: {
    width: '100%',
    height: '90%',
  },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
