import { useState } from 'react';
import { useMarkets } from '../api/hooks.js';
import { todayISO } from '../lib/dates.js';
import { Modal } from './ui/Modal.jsx';

function validar(valores) {
  const errores = {};
  if (!valores.name.trim() || valores.name.trim().length < 3) {
    errores.name = 'The name needs at least 3 characters.';
  }
  if (!valores.launch_date) {
    errores.launch_date = 'The launch date is required.';
  }
  if (!valores.market) {
    errores.market = 'Select a market.';
  }
  return errores;
}

//Launch creation and editing, with controlled inputs and manual validation.
export function LaunchForm({ launch, defaultDate, onClose, onSubmit, isPending }) {
  const { data: markets } = useMarkets();
  const editando = Boolean(launch);

  const [valores, setValores] = useState({
    name: launch?.name ?? '',
    description: launch?.description ?? '',
    launch_date: launch?.launch_date ?? defaultDate ?? todayISO(),
    market: launch?.market ?? 'LATAM',
  });
  const [errores, setErrores] = useState({});

  const cambiar = (campo) => (event) => setValores((prev) => ({ ...prev, [campo]: event.target.value }));

  const enviar = (event) => {
    event.preventDefault();
    const problemas = validar(valores);
    setErrores(problemas);
    if (Object.keys(problemas).length > 0) return;
    onSubmit(valores);
  };

  return (
    <Modal title={editando ? 'Edit launch' : 'New launch'} onClose={onClose}>
      <form className="stack" onSubmit={enviar} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="launch-name">Name</label>
          <input
            id="launch-name"
            className="input"
            aria-invalid={Boolean(errores.name)}
            value={valores.name}
            onChange={cambiar('name')}
            placeholder="Ultraboost 25 · Drop LATAM"
          />
          {errores.name && <span className="field__error">{errores.name}</span>}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="launch-description">Description</label>
          <textarea
            id="launch-description"
            className="textarea"
            value={valores.description}
            onChange={cambiar('description')}
            placeholder="Campaign scope, planned activations, dependencies…"
          />
        </div>

        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: 1 }}>
            <label className="field__label" htmlFor="launch-date">Launch date</label>
            <input
              id="launch-date"
              type="date"
              className="input"
              aria-invalid={Boolean(errores.launch_date)}
              value={valores.launch_date}
              onChange={cambiar('launch_date')}
            />
            {errores.launch_date && <span className="field__error">{errores.launch_date}</span>}
            <span className="field__hint">Must be in the future to submit it for review.</span>
          </div>

          <div className="field" style={{ flex: 1 }}>
            <label className="field__label" htmlFor="launch-market">Market</label>
            <select
              id="launch-market"
              className="select"
              aria-invalid={Boolean(errores.market)}
              value={valores.market}
              onChange={cambiar('market')}
            >
              {(markets?.data ?? []).map((market) => (
                <option key={market.code} value={market.code}>
                  {market.code} · {market.name}
                </option>
              ))}
            </select>
            {errores.market && <span className="field__error">{errores.market}</span>}
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={isPending}>
            {editando ? 'Save changes' : 'Create draft'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
