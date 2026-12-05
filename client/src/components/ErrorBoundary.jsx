import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 560, margin: '60px auto' }}>
        <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
        <p style={{ margin: '12px 0' }}>Please refresh the page. If it keeps happening, call us.</p>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: '#b91c1c' }}>{String(this.state.error?.message || this.state.error)}</pre>
      </div>
    );
  }
}
