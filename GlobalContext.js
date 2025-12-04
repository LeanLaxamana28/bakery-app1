// GlobalContext.js
import React, { createContext, useState, useEffect } from 'react';

// Create context
export const GlobalContext = createContext();

// Provider component
export const GlobalProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [adminModalVisible, setAdminModalVisible] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');

  // Simulate loading (like fetching from AsyncStorage or API)
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500); // half-second loading
    return () => clearTimeout(timer);
  }, []);

  return (
    <GlobalContext.Provider
      value={{
        loading,
        darkMode,
        setDarkMode,
        products,
        setProducts,
        cart,
        setCart,
        adminModalVisible,
        setAdminModalVisible,
        adminPasswordInput,
        setAdminPasswordInput,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};
