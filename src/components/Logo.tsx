import Link from 'next/link';

interface LogoProps {
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  href?: string;
}

const Logo: React.FC<LogoProps> = ({
  color = 'white',
  size = 'md',
  showIcon = true,
  href = '/'
}) => {
  const sizeStyles = {
    sm: { fontSize: '18px', iconSize: 24, iconInner: 14 },
    md: { fontSize: '24px', iconSize: 32, iconInner: 18 },
    lg: { fontSize: '32px', iconSize: 40, iconInner: 22 },
  };

  const { fontSize, iconSize, iconInner } = sizeStyles[size];

  const content = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      {showIcon && (
        <div style={{
          width: `${iconSize}px`,
          height: `${iconSize}px`,
          background: 'linear-gradient(135deg, #00F5D4, #8B5CF6)',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width={iconInner} height={iconInner} viewBox="0 0 24 24" fill="white">
            <path d="M3 3h18v18H3V3zm16 16V5H5v14h14zM7 7h4v4H7V7zm0 6h4v4H7v-4zm6-6h4v4h-4V7zm0 6h4v4h-4v-4z"/>
          </svg>
        </div>
      )}
      <span
        className="pacifico-regular"
        style={{
          color,
          fontSize,
          fontWeight: 400,
        }}
      >
        Seize
      </span>
    </div>
  );

  if (href && href.length > 0) {
    return (
      <Link href={href} style={{ textDecoration: 'none' }}>
        {content}
      </Link>
    );
  }

  return content;
};

export default Logo;
