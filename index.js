import { registerRootComponent } from 'expo';
import React from 'react';
import App from './App';
import { GlobalProvider } from './GlobalContext';

const Root = () => (
  <GlobalProvider>
    <App />
  </GlobalProvider>
);

registerRootComponent(Root);
