import React from 'react';

export type PixelIconName =
  | 'sword'
  | 'flame'
  | 'bolt'
  | 'crown'
  | 'play'
  | 'pause'
  | 'sound'
  | 'mute'
  | 'music'
  | 'skull'
  | 'orb'
  | 'meteor'
  | 'back'
  | 'shuffle'
  | 'trophy'
  | 'gamepad';

interface Props {
  name: PixelIconName;
  size?: number;
  color?: string;
}

export const PixelIcon: React.FC<Props> = ({ name, size = 14, color = 'currentColor' }) => {
  const renderPaths = () => {
    switch (name) {
      case 'play':
        return <path d="M4 2h2v2h2v2h2v4H8v2H6v2H4V2z" fill={color} />;
      case 'pause':
        return (
          <>
            <rect x="3" y="2" width="4" height="12" fill={color} />
            <rect x="9" y="2" width="4" height="12" fill={color} />
          </>
        );
      case 'crown':
        return (
          <path d="M2 12V4h2v2h2V4h2v2h2V4h2v2h2v6H2zm0 1h12v1H2v-1z" fill={color} />
        );
      case 'trophy':
        return (
          <path d="M4 2h8v2h2v3h-2v2h-2v2H9v2h3v1H4v-1h3v-2H6V9H4V7H2V4h2V2zm0 3v1h1V5H4zm7 0v1h1V5h-1z" fill={color} />
        );
      case 'bolt':
        return <path d="M9 1H5L3 8h4l-2 7 7-9H8l1-5z" fill={color} />;
      case 'flame':
        return (
          <path d="M8 1h1v2h2v2h1v3h1v3h-1v2h-2v1H6v-1H4v-2H3V8h1V6h2V4h1V2h1V1zm0 7H6v3h1v1h2v-1h1V9H8V8z" fill={color} />
        );
      case 'meteor':
        return (
          <path d="M11 1h4v2h-2v2h-2v2H9v2H7v2H5v2H2v-3h2V8h2V6h2V4h2V2h1V1zm-7 9h3v3H4v-3z" fill={color} />
        );
      case 'orb':
        return (
          <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2zm2 3v2H5v2h2V7h2V5H7z" fill={color} />
        );
      case 'skull':
        return (
          <path d="M4 2h8v2h2v6h-2v2h-1v2H9v-2H7v2H5v-2H4v-2H2V4h2V2zm1 4v2h2V6H5zm4 0v2h2V6H9z" fill={color} />
        );
      case 'sword':
        return (
          <path d="M12 1h3v3h-1v2h-2v2h-2v2H8v1h1v2H7v-1H6v2H4v-2H2v-2h2V9H3V7h2v1h1V6h2V4h2V2h2V1z" fill={color} />
        );
      case 'sound':
        return (
          <path d="M2 6h3l4-4v12l-4-4H2V6zm9-1h1v6h-1V5zm2-2h1v10h-1V3z" fill={color} />
        );
      case 'mute':
        return (
          <path d="M2 6h3l4-4v12l-4-4H2V6zm9 0h1v1h1v1h1v1h-1v1h-1v1h-1V9h1V8h-1V6zm3 0h1v1h-1V6zm0 4h1v1h-1v-1z" fill={color} />
        );
      case 'music':
        return (
          <path d="M6 2h8v8h-1v2h-3v-2h2V5H8v7H5v2H2v-2h2v-1h2V2z" fill={color} />
        );
      case 'back':
        return <path d="M8 2v2H6v2H4v2H2v2h2v2h2v2h2v-3h6V5H8V2z" fill={color} />;
      case 'shuffle':
        return (
          <path d="M2 4h3v1h2v2H5V6H2V4zm9-2l3 3-3 3V6H8v1H6V5h2V4h3V2zM2 10h3V9h2v2H5v1H2v-2zm9-1l3 3-3 3v-2H8v-1H6v-2h2v1h3V9z" fill={color} />
        );
      case 'gamepad':
        return (
          <path d="M2 4h12v2h1v5h-1v2h-3v-2H5v2H2v-2H1V6h1V4zm2 2v1H3v2h1v1h2V9h1V7H6V6H4zm6 1v1h1V7h-1zm2 1v1h1V8h-1z" fill={color} />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      {renderPaths()}
    </svg>
  );
};
