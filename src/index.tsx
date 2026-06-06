import React from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#178f7a',
          colorInfo: '#326fd1',
          colorSuccess: '#22a06b',
          colorWarning: '#d89614',
          colorText: '#1d2b2f',
          colorTextSecondary: '#627176',
          colorBorder: '#dbe5e2',
          borderRadius: 8,
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        },
        components: {
          Card: {
            borderRadiusLG: 8
          },
          Button: {
            borderRadius: 8
          },
          Input: {
            borderRadius: 8
          },
          Tag: {
            borderRadiusSM: 6
          }
        }
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
