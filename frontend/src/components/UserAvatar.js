import React, { useState } from 'react';

const COLORS = [
  '#58a6ff', '#3fb950', '#d29922', '#f85149',
  '#bc8cff', '#f778ba', '#79c0ff', '#56d364',
  '#e3b341', '#ff7b72', '#d2a8ff', '#ff9bce',
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function getColorForUser(username) {
  return COLORS[hashString(username) % COLORS.length];
}

export default function UserAvatar({ username, color, size = 32 }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const bgColor = color || getColorForUser(username || 'U');
  const initial = (username || 'U')[0].toUpperCase();

  return (
    <div
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: bgColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0d1117',
          fontSize: size * 0.45,
          fontWeight: 700,
          flexShrink: 0,
          border: '2px solid #0d1117',
        }}
      >
        {initial}
      </div>
      {showTooltip && username && (
        <div
          style={{
            position: 'absolute',
            bottom: '110%',
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#1f2937',
            color: '#f0f6fc',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 12,
            whiteSpace: 'nowrap',
            zIndex: 1000,
            boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
          }}
        >
          {username}
        </div>
      )}
    </div>
  );
}
