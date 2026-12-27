import {Component, type ErrorInfo, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {Analytics} from '@vercel/analytics/react';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, message: error?.message || 'Đã xảy ra lỗi hiển thị.'};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FINMATH 12 render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#10131F',
            color: '#F4F3EE',
            fontFamily: 'Be Vietnam Pro, system-ui, sans-serif',
            textAlign: 'center',
          }}
        >
          <h1 style={{fontSize: '24px', fontWeight: 700, marginBottom: '8px'}}>
            FINMATH 12 đang gặp sự cố hiển thị
          </h1>
          <p style={{fontSize: '14px', color: '#A9B2C5', maxWidth: '480px', marginBottom: '16px'}}>
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              backgroundColor: '#C6F36B',
              color: '#10131F',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Tải lại trang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <>
      <App />
      <Analytics />
    </>
  </AppErrorBoundary>,
);
