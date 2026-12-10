import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {HelmetProvider} from 'react-helmet-async';
import {Provider} from 'react-redux';
import {BrowserRouter} from 'react-router';
import App from './App';
import {ToastProvider} from './components/Toast';
import GlobalStyles from './GlobalStyles';
import './i18n/i18n';
import {store} from './store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <HelmetProvider>
        <BrowserRouter>
          <ToastProvider>
            <App />
          </ToastProvider>
        </BrowserRouter>
        <GlobalStyles />
      </HelmetProvider>
    </Provider>
  </StrictMode>
);
