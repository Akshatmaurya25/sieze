import { useTheme } from '@/contexts/ThemeContext';

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      style={{
        background: isDark ? '#374151' : '#f3f4f6',
        border: 'none',
        borderRadius: '8px',
        padding: '8px 12px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '14px',
        fontWeight: '600',
        color: isDark ? '#f9fafb' : '#1f2937',
        transition: 'all 0.2s ease',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background = isDark ? '#4b5563' : '#e5e7eb';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background = isDark ? '#374151' : '#f3f4f6';
      }}
    >
      {isDark ? (
        <>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r="5" strokeWidth="2" />
            <line x1="12" y1="1" x2="12" y2="3" strokeWidth="2" />
            <line x1="12" y1="21" x2="12" y2="23" strokeWidth="2" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" strokeWidth="2" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" strokeWidth="2" />
            <line x1="1" y1="12" x2="3" y2="12" strokeWidth="2" />
            <line x1="21" y1="12" x2="23" y2="12" strokeWidth="2" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" strokeWidth="2" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" strokeWidth="2" />
          </svg>
          Light
        </>
      ) : (
        <>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" strokeWidth="2" />
          </svg>
          Dark
        </>
      )}
    </button>
  );
}
