import { useState } from 'react';
import { ScrollText, X } from 'lucide-react';
import type { HistoryEntry } from '../engine/types';

interface HistoryModalProps {
  entries: HistoryEntry[];
  onClose: () => void;
}

const CATEGORIES: Array<'all' | HistoryEntry['category']> = [
  'all',
  'life',
  'breakthrough',
  'upper_realm',
  'legacy',
  'dilemma',
  'organization',
  'economy',
  'seclusion',
];

export function HistoryModal({ entries, onClose }: HistoryModalProps) {
  const [filter, setFilter] = useState<'all' | HistoryEntry['category']>('all');
  const visible = filter === 'all' ? entries : entries.filter((e) => e.category === filter);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Jianghu History Book">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(720px, 100%)' }}>
        <div className="row-between">
          <h2 className="section-title">
            <ScrollText size={17} />
            Jianghu History Book
          </h2>
          <button type="button" className="btn" onClick={onClose} style={{ padding: '4px 8px' }}>
            <X size={16} />
          </button>
        </div>

        <div className="tab-bar" style={{ marginBottom: 0 }}>
          {CATEGORIES.map((c) => (
            <button
              key={c.replace('_', ' ')}
              type="button"
              className={`tab-btn ${filter === c ? 'active' : ''}`}
              onClick={() => setFilter(c)}
              style={{ textTransform: 'capitalize' }}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="stack" style={{ gap: 6, maxHeight: '55vh', overflowY: 'auto' }}>
          {visible.length === 0 ? (
            <div className="muted">No records under this filter yet.</div>
          ) : (
            visible.map((entry) => (
              <div key={entry.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="badge">Y{entry.year} · {entry.season}</span>
                    <span className="tiny">Age {entry.age}</span>
                    <span className="tiny" style={{ textTransform: 'capitalize' }}>[{entry.category.replace('_', ' ')}]{entry.milestone ? ' · Milestone' : ''}</span>
                  </div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>{entry.summary}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
