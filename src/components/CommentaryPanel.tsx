import React from 'react';
import type { LogEntry } from '../types';

interface Props {
  logs: LogEntry[];
}

export const CommentaryPanel: React.FC<Props> = ({ logs }) => {
  return (
    <aside className="commentary-panel pixel-box">
      <div className="panel-title">LIVE FEED</div>
      <div className="commentary-list">
        {logs.length === 0 ? (
          <div className="commentary-empty">Waiting for the clash...</div>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className={`log-row log-${entry.kind}`}>
              <span className="log-time">{formatTime(entry.time)}</span>
              <span className="log-text" style={{ color: entry.color }}>
                {entry.text}
              </span>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

function formatTime(s: number): string {
  const secs = Math.floor(s);
  const m = Math.floor(secs / 60);
  const r = secs % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}
