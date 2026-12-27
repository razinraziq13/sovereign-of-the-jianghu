import { useState } from 'react';
import { Copy, Download, RotateCcw, Upload, Wand2, X } from 'lucide-react';
import { deserializeSave, serializeSave } from '../engine/storage';
import type { GameState } from '../engine/types';

interface SaveModalProps {
  state: GameState;
  onClose: () => void;
  onImportState: (next: GameState) => void;
  onResetNewLife: () => void;
  onOpenCheats: () => void;
}

export function SaveModal({ state, onClose, onImportState, onResetNewLife, onOpenCheats }: SaveModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleDownload = () => {
    const json = serializeSave(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sotj_${state.cultivator.name.toLowerCase().replace(/\s+/g, '_')}_y${state.calendar.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported save file as JSON.');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(serializeSave(state));
      setFeedback('Copied save JSON to clipboard.');
    } catch {
      setFeedback('Clipboard unavailable. Use Download JSON instead.');
    }
  };

  const handleImport = () => {
    try {
      const loaded = deserializeSave(importText.trim());
      onImportState(loaded);
      setFeedback('Save imported successfully.');
      onClose();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to parse save JSON.');
    }
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const loaded = deserializeSave(String(reader.result));
        onImportState(loaded);
        onClose();
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Invalid save file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Save and Load">
      <div className="modal-box ink-panel-strong stack">
        <div className="row-between">
          <h2 className="section-title">Save Scroll & Transfer</h2>
          <button type="button" className="btn" onClick={onClose} style={{ padding: '4px 8px' }}>
            <X size={16} />
          </button>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Auto-saves locally after every decision. Export JSON to transfer your cultivator, world date, and remaining 600s seasonal Qi allowance across devices.
        </p>

        <div className="row">
          <button type="button" className="btn btn-primary" onClick={handleDownload}>
            <Download size={14} />
            Export JSON File
          </button>
          <button type="button" className="btn" onClick={handleCopy}>
            <Copy size={14} />
            Copy Save JSON
          </button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Import File
            <input
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <div>
          <label className="field-label" htmlFor="import-save-text">
            Paste Save JSON
          </label>
          <textarea
            id="import-save-text"
            className="textarea-input"
            rows={5}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"schema":"sovereign-of-the-jianghu","version":1,...}'
          />
          <button
            type="button"
            className="btn"
            style={{ marginTop: 8 }}
            disabled={!importText.trim()}
            onClick={handleImport}
          >
            Load Pasted JSON
          </button>
        </div>

        {feedback && <div className="tiny" style={{ color: 'var(--accent-strong)' }}>{feedback}</div>}

        <div className="divider" />
        <div className="row-between">
          <button
            type="button"
            className="btn btn-jade"
            onClick={() => {
              onClose();
              onOpenCheats();
            }}
          >
            <Wand2 size={14} />
            Open Cheat Mode
          </button>
          <button type="button" className="btn btn-danger" onClick={onResetNewLife}>
            <RotateCcw size={14} />
            New Life
          </button>
        </div>
      </div>
    </div>
  );
}
