import { useState } from 'react';
import { ASSET_TYPE_LABELS, ASSET_TYPES } from '../../shared/schemas.js';
import { api } from '../api/client.js';
import { useToast } from './ui/Toast.jsx';

const ICONOS = { IMAGE: '🖼', VIDEO: '🎬', DOC: '📄', LINK: '🔗' };

function validar(form) {
  const errores = {};
  if (!form.name.trim()) errores.name = 'The asset needs a name.';
  if (!/^https?:\/\/.+/.test(form.url.trim())) errores.url = 'Must be a URL starting with http:// or https://.';
  return errores;
}

/*A launch's assets.
 They're registered by URL, not by file upload. Adding or removing one can enable or block `submit` (the `hasAtLeastOneAsset` guard), so after every
 change `onChanged` is called so the parent requests the full detail view again and the available actions get recalculated.
 */
export function AssetList({ launch, editable, onChanged }) {
  const toast = useToast();
  const [abierto, setAbierto] = useState(false);
  const [form, setForm] = useState({ type: 'IMAGE', name: '', url: '' });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [quitando, setQuitando] = useState(false);

  const enviar = async (event) => {
    event.preventDefault();
    const problemas = validar(form);
    setErrores(problemas);
    if (Object.keys(problemas).length > 0) return;

    setEnviando(true);
    try {
      await api.addAsset(launch.id, form);
      setForm({ type: 'IMAGE', name: '', url: '' });
      setErrores({});
      setAbierto(false);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const quitar = async (assetId) => {
    setQuitando(true);
    try {
      await api.removeAsset(launch.id, assetId);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setQuitando(false);
    }
  };

  return (
    <div className="stack stack--tight">
      {launch.assets.length === 0 && (
        <p className="small muted">No assets. At least one is needed to submit for review.</p>
      )}

      {launch.assets.map((asset) => (
        <div key={asset.id} className="row row--between" style={{ gap: 8 }}>
          <div className="row" style={{ gap: 8, minWidth: 0 }}>
            <span aria-hidden="true">{ICONOS[asset.type]}</span>
            <a
              href={asset.url}
              target="_blank"
              rel="noreferrer noopener"
              style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {asset.name}
            </a>
            <span className="small faint nowrap">{ASSET_TYPE_LABELS[asset.type]}</span>
          </div>

          {editable && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => quitar(asset.id)}
              disabled={quitando}
              aria-label={`Remove ${asset.name}`}
            >
              ✕
            </button>
          )}
        </div>
      ))}

      {editable && !abierto && (
        <button type="button" className="btn btn--sm" onClick={() => setAbierto(true)}>
          + Add asset
        </button>
      )}

      {editable && abierto && (
        <form className="stack stack--tight" onSubmit={enviar} style={{ marginTop: 8 }}>
          <div className="field">
            <label className="field__label" htmlFor="asset-type">Type</label>
            <select
              id="asset-type"
              className="select"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              {ASSET_TYPES.map((tipo) => (
                <option key={tipo} value={tipo}>{ASSET_TYPE_LABELS[tipo]}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="asset-name">Name</label>
            <input
              id="asset-name"
              className="input"
              value={form.name}
              aria-invalid={Boolean(errores.name)}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="key-visual.jpg"
            />
            {errores.name && <span className="field__error">{errores.name}</span>}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="asset-url">URL</label>
            <input
              id="asset-url"
              className="input"
              value={form.url}
              aria-invalid={Boolean(errores.url)}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              placeholder="https://assets.example.com/…"
            />
            {errores.url && <span className="field__error">{errores.url}</span>}
          </div>

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn--sm" onClick={() => setAbierto(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary btn--sm" disabled={enviando}>
              Add
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
