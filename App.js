// App.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Switch,
  ImageBackground,
  Image,
  ScrollView,
  Modal,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";

const BACKGROUND =
  "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1470&q=80";
const STORAGE_KEY = "@bakery_products_v1";
const CART_KEY = "@bakery_cart_v1";
const THEME_KEY = "@bakery_theme_v1";
const ADMIN_PASSWORD = "admin123";
const CATEGORIES = ["Bread", "Cake", "Pastry", "Drinks", "Other"];

// ----------------- Utilities -----------------
const formatNumber = (n) => Number(n).toLocaleString();

// ----------------- AppButton Component -----------------
const AppButton = ({ title, onPress, type = "primary" }) => {
  const bgColor =
    type === "primary" ? "#007AFF" : type === "danger" ? "#FF3B30" : "transparent";
  const textColor = type === "ghost" ? "#007AFF" : "#fff";
  const border = type === "ghost" ? { borderWidth: 1, borderColor: "#007AFF" } : {};
  return (
    <TouchableOpacity
      style={[
        { backgroundColor: bgColor, padding: 12, borderRadius: 8, flex: 1, alignItems: "center" },
        border,
      ]}
      onPress={onPress}
    >
      <Text style={{ color: textColor, fontWeight: "bold" }}>{title}</Text>
    </TouchableOpacity>
  );
};

// ----------------- ThemeContainer -----------------
const ThemeContainer = ({ darkMode, children }) => {
  if (darkMode === null) return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  return (
    <ImageBackground source={{ uri: BACKGROUND }} style={styles.background}>
      <View style={[styles.overlay, darkMode ? styles.overlayDark : styles.overlayLight]} />
      <View style={styles.safeArea}>{children}</View>
    </ImageBackground>
  );
};

// ----------------- ProductCard -----------------
const ProductCard = ({ item, onEdit, onDelete, onAddToCart, darkMode }) => (
  <View style={[styles.card, darkMode && styles.cardDark]}>
    <View style={{ flexDirection: "row", gap: 12 }}>
      {item.imageUri ? (
        <Image source={{ uri: item.imageUri }} style={styles.thumbnail} />
      ) : (
        <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
          <Text style={styles.thumbnailText}>No Image</Text>
        </View>
      )}
      <View style={{ justifyContent: "center", flexShrink: 1 }}>
        <Text style={[styles.cardTitle, darkMode && styles.textLight]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.cardSubtitle, darkMode && styles.textLight]}>
          {item.category} • ₱ {formatNumber(item.price)}
        </Text>
        <Text style={[styles.cardSubtitleSmall, darkMode && styles.textLight]}>
          Stock: {item.stock}
        </Text>
      </View>
    </View>
    <View style={styles.cardActions}>
      {onEdit && <AppButton title="Edit" onPress={() => onEdit(item)} />}
      {onDelete && <AppButton title="Delete" type="danger" onPress={() => onDelete(item.id)} />}
      {onAddToCart && item.stock > 0 && (
        <AppButton title="Add to Cart" type="primary" onPress={() => onAddToCart(item.id, 1)} />
      )}
    </View>
  </View>
);

// ----------------- Screens -----------------
const HomeScreen = ({
  products,
  cart,
  setScreen,
  darkMode,
  setDarkMode,
  addToCart,
  clearAllData,
  openAdminModal,
}) => {
  const displayedProducts = products.filter((p) => p.stock > 0);
  return (
    <ThemeContainer darkMode={darkMode}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, darkMode && styles.textLight]}>Flour & Bloom</Text>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={[styles.smallMuted, darkMode && styles.textLight]}>Theme</Text>
          <Switch value={darkMode} onValueChange={setDarkMode} />
        </View>
      </View>
      <Text style={[styles.subtitle, darkMode && styles.textLight]}>
        Shop for your favorite bakery items.
      </Text>
      <FlatList
        data={displayedProducts}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ProductCard item={item} onAddToCart={addToCart} darkMode={darkMode} />}
        ListEmptyComponent={
          <Text style={[styles.smallMuted, darkMode && styles.textLight]}>No products available</Text>
        }
      />

      <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
        <AppButton title={`Go to Cart (${cart.length})`} onPress={() => setScreen("cart")} />
        <AppButton title="Admin Mode" onPress={openAdminModal} />
      </View>

      <View style={{ marginTop: 10 }}>
        <AppButton title="Clear All Data" type="danger" onPress={clearAllData} />
      </View>
    </ThemeContainer>
  );
};

const ManageScreen = ({ products, setProducts, darkMode, setScreen }) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [imageUri, setImageUri] = useState("");
  const [editingId, setEditingId] = useState(null);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert("Permission required");
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images });
    if (!result.canceled) {
      const uri = result.assets?.[0]?.uri ?? result.uri;
      setImageUri(uri);
    }
  };

  const resetForm = () => {
    setName("");
    setPrice("");
    setStock("");
    setCategory(CATEGORIES[0]);
    setImageUri("");
    setEditingId(null);
  };

  const validate = () => {
    if (!name.trim()) return Alert.alert("Validation", "Enter product name.");
    if (!price || isNaN(Number(price))) return Alert.alert("Validation", "Invalid price.");
    if (!stock || isNaN(Number(stock))) return Alert.alert("Validation", "Invalid stock.");
    return true;
  };

  const addOrUpdate = async () => {
    if (!validate()) return;
    let updatedProducts;
    if (editingId) {
      updatedProducts = products.map((p) =>
        p.id === editingId
          ? { ...p, name: name.trim(), price: Number(price), stock: Number(stock), category, imageUri }
          : p
      );
    } else {
      const newProd = { id: Date.now().toString(), name: name.trim(), price: Number(price), stock: Number(stock), category, imageUri };
      updatedProducts = [newProd, ...products];
    }
    setProducts(updatedProducts);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProducts));
    resetForm();
  };

  const startEdit = (item) => {
    setName(item.name);
    setPrice(String(item.price));
    setStock(String(item.stock));
    setCategory(item.category);
    setImageUri(item.imageUri || "");
    setEditingId(item.id);
  };

  const removeProduct = (id) => {
    Alert.alert(
      "Confirm delete",
      "Are you sure you want to delete this product?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const updated = products.filter((p) => p.id !== id);
              setProducts(updated);
              await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            } catch (error) {
              Alert.alert("Error", "Failed to delete product");
            }
          },
        },
      ]
    );
  };

  return (
    <ThemeContainer darkMode={darkMode}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => setScreen("home")}>
          <Text style={[styles.linkBack, darkMode && styles.textLight]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, darkMode && styles.textLight]}>Manage Products</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={{ flex: 1, marginBottom: 120 }}>
        <View style={[styles.formCard, darkMode && styles.cardDark]}>
          <Text style={[styles.formTitle, darkMode && styles.textLight]}>{editingId ? "Edit Product" : "Add Product"}</Text>
          <TextInput placeholder="Name" value={name} onChangeText={setName} style={[styles.input, darkMode && styles.inputDark]} />
          <TextInput placeholder="Price" value={price} onChangeText={setPrice} keyboardType="numeric" style={[styles.input, darkMode && styles.inputDark]} />
          <TextInput placeholder="Stock" value={stock} onChangeText={setStock} keyboardType="numeric" style={[styles.input, darkMode && styles.inputDark]} />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity key={c} style={[styles.categoryChip, category === c && styles.categoryChipActive]} onPress={() => setCategory(c)}>
                <Text style={darkMode && { color: "#fff" }}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TextInput placeholder="Image URL" value={imageUri} onChangeText={setImageUri} style={[styles.input, darkMode && styles.inputDark]} />

          <View style={{ flexDirection: "row", gap: 10 }}>
            <AppButton title={editingId ? "Update" : "Add Product"} onPress={addOrUpdate} />
            <AppButton title="Clear" type="ghost" onPress={resetForm} />
          </View>
        </View>

        <FlatList
          data={products}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <ProductCard item={item} onEdit={startEdit} onDelete={removeProduct} darkMode={darkMode} />
          )}
          ListEmptyComponent={<Text style={[styles.smallMuted, darkMode && styles.textLight]}>No products</Text>}
        />
      </ScrollView>
    </ThemeContainer>
  );
};

const CartScreen = ({ cart, setCart, products, setProducts, darkMode, setScreen }) => {
  const [customerName, setCustomerName] = useState("");
  const items = cart.map((c) => ({ ...c, product: products.find((p) => p.id === c.productId) }));

  const removeFromCart = async (productId) => {
    const item = cart.find((c) => c.productId === productId);
    if (!item) return;
    setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, stock: p.stock + item.qty } : p)));
    const newCart = cart.filter((c) => c.productId !== productId);
    setCart(newCart);
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(newCart));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  };

  const checkout = async () => {
    if (!customerName.trim()) return Alert.alert("Enter customer name");
    if (cart.length === 0) return Alert.alert("Cart is empty");

    let receipt = `Customer: ${customerName}\n\nItems:\n`;
    let total = 0;
    items.forEach((it) => {
      if (it.product) {
        const subtotal = it.product.price * it.qty;
        total += subtotal;
        receipt += `${it.product.name} x${it.qty} - ₱${formatNumber(subtotal)}\n`;
      }
    });
    receipt += `\nTotal: ₱${formatNumber(total)}`;
    Alert.alert("Receipt", receipt);

    setCart([]);
    setCustomerName("");
    await AsyncStorage.setItem(CART_KEY, JSON.stringify([]));
  };

  const cartTotal = items.reduce((s, it) => s + (it.product ? it.product.price * it.qty : 0), 0);

  return (
    <ThemeContainer darkMode={darkMode}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => setScreen("home")}>
          <Text style={[styles.linkBack, darkMode && styles.textLight]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, darkMode && styles.textLight]}>Cart</Text>
        <View style={{ width: 60 }} />
      </View>

      <TextInput
        placeholder="Customer Name"
        value={customerName}
        onChangeText={setCustomerName}
        style={[styles.input, darkMode && styles.inputDark]}
      />

      <FlatList
        data={items}
        keyExtractor={(i) => i.productId}
        renderItem={({ item }) => (
          <View style={[styles.cartRow, darkMode && styles.cardDark]}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              {item.product?.imageUri ? (
                <Image source={{ uri: item.product.imageUri }} style={styles.cartThumb} />
              ) : (
                <View style={[styles.cartThumb, styles.thumbnailPlaceholder]}>
                  <Text style={styles.thumbnailText}>No</Text>
                </View>
              )}
              <View>
                <Text style={[styles.cardTitle, darkMode && styles.textLight]}>{item.product?.name}</Text>
                <Text style={[styles.cardSubtitle, darkMode && styles.textLight]}>
                  ₱ {formatNumber(item.product?.price)} • Qty: {item.qty}
                </Text>
              </View>
            </View>
            <AppButton title="Remove" type="danger" onPress={() => removeFromCart(item.productId)} />
          </View>
        )}
        ListEmptyComponent={<Text style={[styles.smallMuted, darkMode && styles.textLight]}>Cart is empty</Text>}
      />

      <Text style={[styles.sectionTitle, darkMode && styles.textLight]}>Total: ₱ {formatNumber(cartTotal)}</Text>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 0, marginBottom: 20 }}>
        <AppButton title="Checkout" onPress={checkout} />
        <AppButton
          title="Clear Cart"
          type="ghost"
          onPress={async () => {
            cart.forEach((c) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === c.productId ? { ...p, stock: p.stock + c.qty } : p))
              );
            });
            setCart([]);
            await AsyncStorage.setItem(CART_KEY, JSON.stringify([]));
          }}
        />
      </View>
    </ThemeContainer>
  );
};

// ----------------- Main App -----------------
export default function App() {
  const [screen, setScreen] = useState("home");
  const [darkMode, setDarkMode] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [adminModalVisible, setAdminModalVisible] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");

  useEffect(() => {
    async function load() {
      const rawProducts = await AsyncStorage.getItem(STORAGE_KEY);
      const rawCart = await AsyncStorage.getItem(CART_KEY);
      const rawTheme = await AsyncStorage.getItem(THEME_KEY);
      if (rawProducts) setProducts(JSON.parse(rawProducts));
      if (rawCart) setCart(JSON.parse(rawCart));
      if (rawTheme) setDarkMode(JSON.parse(rawTheme));
      else setDarkMode(false);
    }
    load();
  }, []);

  useEffect(() => { AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(products)); }, [products]);
  useEffect(() => { AsyncStorage.setItem(CART_KEY, JSON.stringify(cart)); }, [cart]);
  useEffect(() => { if (darkMode !== null) AsyncStorage.setItem(THEME_KEY, JSON.stringify(darkMode)); }, [darkMode]);

  const addToCart = (productId, qty = 1) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return Alert.alert("Error", "Product not found");
    if (prod.stock < qty) return Alert.alert("Out of stock");

    const existing = cart.find((c) => c.productId === productId);
    const newCart = existing
      ? cart.map((c) => (c.productId === productId ? { ...c, qty: c.qty + qty } : c))
      : [{ productId, qty }, ...cart];

    setCart(newCart);
    setProducts(products.map((p) => (p.id === productId ? { ...p, stock: p.stock - qty } : p)));
  };

  const clearAllData = () => {
    Alert.alert(
      "Clear all?",
      "This will remove all products, cart, and theme.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([STORAGE_KEY, CART_KEY, THEME_KEY]);
              setProducts([]);
              setCart([]);
              setDarkMode(false);
              setScreen("home");
            } catch (error) {
              Alert.alert("Error", "Failed to clear data");
            }
          },
        },
      ]
    );
  };

  const openAdminModal = () => {
    setAdminModalVisible(true);
    setAdminPasswordInput("");
  };

  const tryAdminLogin = () => {
    if (adminPasswordInput === ADMIN_PASSWORD) {
      setScreen("manage");
      setAdminModalVisible(false);
    } else {
      Alert.alert("Incorrect password");
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {screen === "home" && (
        <HomeScreen
          products={products}
          cart={cart}
          setScreen={setScreen}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          addToCart={addToCart}
          clearAllData={clearAllData}
          openAdminModal={openAdminModal}
        />
      )}
      {screen === "manage" && (
        <ManageScreen products={products} setProducts={setProducts} darkMode={darkMode} setScreen={setScreen} />
      )}
      {screen === "cart" && (
        <CartScreen cart={cart} setCart={setCart} products={products} setProducts={setProducts} darkMode={darkMode} setScreen={setScreen} />
      )}

      <Modal visible={adminModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, darkMode && styles.cardDark]}>
            <Text style={[styles.title, darkMode && styles.textLight]}>Admin Login</Text>
            <TextInput
              placeholder="Enter Password"
              secureTextEntry
              value={adminPasswordInput}
              onChangeText={setAdminPasswordInput}
              style={[styles.input, darkMode && styles.inputDark]}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <AppButton title="Cancel" type="ghost" onPress={() => setAdminModalVisible(false)} />
              <AppButton title="Login" onPress={tryAdminLogin} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ----------------- Styles -----------------
const styles = StyleSheet.create({
  background: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject },
  overlayLight: { backgroundColor: "rgba(255,255,255,0.3)" },
  overlayDark: { backgroundColor: "rgba(0,0,0,0.3)" },
  safeArea: { flex: 1, padding: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 24, fontWeight: "bold" },
  subtitle: { fontSize: 16, marginBottom: 12 },
  textLight: { color: "#fff" },
  smallMuted: { fontSize: 12, color: "#555" },
  card: { padding: 12, borderRadius: 8, backgroundColor: "#fff", marginVertical: 6 },
  cardDark: { backgroundColor: "#333" },
  cardTitle: { fontWeight: "bold", fontSize: 16 },
  cardSubtitle: { fontSize: 14 },
  cardSubtitleSmall: { fontSize: 12 },
  cardActions: { flexDirection: "row", gap: 6, marginTop: 6 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 8, borderRadius: 6, marginVertical: 4, backgroundColor: "#fff" },
  inputDark: { backgroundColor: "#555", color: "#fff", borderColor: "#777" },
  thumbnail: { width: 60, height: 60, borderRadius: 6 },
  thumbnailPlaceholder: { justifyContent: "center", alignItems: "center", backgroundColor: "#aaa" },
  thumbnailText: { color: "#fff", fontSize: 10 },
  formCard: { padding: 12, borderRadius: 8, backgroundColor: "#fff", marginBottom: 12 },
  formTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  categoryChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: "#ccc", marginRight: 6 },
  categoryChipActive: { backgroundColor: "#007AFF", borderColor: "#007AFF", color: "#fff" },
  linkBack: { fontSize: 16 },
  cartRow: { padding: 12, marginVertical: 6, borderRadius: 8, backgroundColor: "#fff", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cartThumb: { width: 50, height: 50, borderRadius: 6 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", marginTop: 12 },
  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  modalContent: { backgroundColor: "#fff", padding: 20, borderRadius: 8, width: "90%" },
});
