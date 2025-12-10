// src/screens/OrderHistory.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Color from '../../constants/colors';

const { width } = Dimensions.get('window');

/* ----------------------------------
   Skeleton Card While Loading
---------------------------------- */
const SkeletonCard = () => (
  <View style={styles.card}>
    <View style={styles.skelLineShort} />
    <View style={styles.skelLine} />
    <View style={styles.skelLine} />
    <View style={styles.skelLineSmall} />
  </View>
);

export default function OrderHistory({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);

    try {
      const raw = await AsyncStorage.getItem('orders');
      const list = raw ? JSON.parse(raw) : [];

      // Sort latest → oldest
      setOrders(list.reverse());
    } catch (err) {
      console.warn('Failed to load orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadOrders);
    return unsubscribe;
  }, [navigation]);

  /* ----------------------------------
        Custom Header
  ---------------------------------- */
  const Header = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIconBtn}>
        <Icon name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>

      <Text style={styles.headerTitle}>Order History</Text>

      {/* Right placeholder */}
      <TouchableOpacity style={styles.headerIconBtn}>
        <Icon name="receipt-outline" size={24} color="transparent" />
      </TouchableOpacity>
    </View>
  );

  /* ----------------------------------
        Render Each Order Item
  ---------------------------------- */
  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.orderId}>Order ID: {item.id}</Text>
      <Text style={styles.info}>Date: {new Date(item.date).toLocaleString()}</Text>
      <Text style={styles.info}>Items: {item.items.length}</Text>

      {/* Product List */}
      <View style={{ marginTop: 12 }}>
        {item.items.map((prod) => (
          <View key={prod.id} style={styles.productRow}>
            <Image
              source={{ uri: prod.image }}
              style={styles.productImg}
              resizeMode="contain"
            />

            <View style={{ flex: 1, paddingLeft: 10 }}>
              <Text numberOfLines={2} style={styles.productTitle}>
                {prod.title}
              </Text>
              <Text style={styles.productPrice}>
                ₹{prod.price} × {prod.qty} = ₹{(prod.price * prod.qty).toFixed(2)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.total}>Total: ₹{item.total.toFixed(2)}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Color.bgMain }}>
      {/* Header */}
      <Header />

      {/* Skeleton Loader */}
      {loading ? (
        <ScrollView contentContainerStyle={{ padding: 12 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={`skel-${i}`} />
          ))}
        </ScrollView>
      ) : orders.length === 0 ? (
        <View style={styles.center}>
          <Icon name="file-tray-outline" size={50} color={Color.Grey} />
          <Text style={styles.emptyText}>No Order History Found</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

/* ----------------------------------
      STYLES
---------------------------------- */
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: Color.bgPrimary,
    alignItems: 'center',
  },
  headerIconBtn: {
    padding: 6,
    marginRight: 10,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    color: Color.textWhite,
    fontWeight: '700',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: Color.Grey,
    marginTop: 12,
    fontSize: 16,
    fontWeight: '600',
  },

  card: {
    backgroundColor: Color.bgWhite,
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
    elevation: 2,
  },

  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: Color.textDark,
    marginBottom: 4,
  },
  info: {
    fontSize: 14,
    color: Color.Grey,
    marginTop: 2,
  },
  total: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: '800',
    color: Color.textBlack,
  },

  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: '#f1f1f1',
  },
  productImg: {
    width: 55,
    height: 55,
    borderRadius: 8,
    backgroundColor: '#fafafa',
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Color.textDark,
  },
  productPrice: {
    fontSize: 13,
    marginTop: 4,
    color: Color.Grey,
  },

  /* Skeleton Loader */
  skelLine: {
    height: 12,
    width: '80%',
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginBottom: 8,
  },
  skelLineShort: {
    height: 14,
    width: '40%',
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginBottom: 8,
  },
  skelLineSmall: {
    height: 10,
    width: '30%',
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginTop: 6,
  },
});
