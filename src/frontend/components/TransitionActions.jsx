import { useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from './ui/Toast.jsx';
import { Modal } from './ui/Modal.jsx';

/*It doesn't know what "approve" means, who can do it, or in which status it's allowed. It walks `available_transitions` which comes from the
 backend and renders one button per entry, disabled with its reason in the tooltip when `enabled` is false. Adding a new status to the flow doesn't touch this file.
 */
export function TransitionActions({ launch, onChanged }) {
  const toast = useToast();
  const [pendiente, setPendiente] = useState(null);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);

  const transiciones = launch.available_transitions ?? [];

  if (transiciones.length === 0) {
    return (
      <p className="small muted">
        {launch.status === 'PUBLISHED'
          ? 'Published: the flow has ended.'
          : 'No actions available from this status.'}
      </p>
    );
  }

  const ejecutar = async (action, comment) => {
    setEnviando(true);
    try {
      const actualizado = await api.transition(launch.id, action, comment);
      toast.success(`Status updated to ${actualizado.status}.`);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const alPulsar = (accion) => {
    if (accion.requires_comment) {
      setComentario('');
      setPendiente(accion);
    } else {
      ejecutar(accion.action);
    }
  };

  const confirmar = (event) => {
    event.preventDefault();
    if (!comentario.trim()) return;
    ejecutar(pendiente.action, comentario);
    setPendiente(null);
  };

  return (
    <>
      <div className="stack stack--tight">
        {transiciones.map((accion) => (
          <button
            key={accion.action}
            type="button"
            className={`btn ${accion.tone === 'danger' ? 'btn--danger' : 'btn--primary'}`}
            disabled={!accion.enabled || enviando}
            onClick={() => alPulsar(accion)}
            title={accion.reason ?? undefined}
          >
            {accion.label}
          </button>
        ))}

        {transiciones.filter((a) => !a.enabled && a.reason).map((accion) => (
          <p key={`${accion.action}-motivo`} className="small muted">
            {accion.label}: {accion.reason}
          </p>
        ))}
      </div>

      {pendiente && (
        <Modal title={pendiente.label} onClose={() => setPendiente(null)}>
          <form className="stack" onSubmit={confirmar}>
            <div className="field">
              <label className="field__label" htmlFor="transition-comment">
                Reason (required)
              </label>
              <textarea
                id="transition-comment"
                className="textarea"
                value={comentario}
                onChange={(event) => setComentario(event.target.value)}
                placeholder="Explain what needs fixing so whoever receives it knows where to start."
                maxLength={500}
              />
              <span className="field__hint">{comentario.length}/500</span>
            </div>

            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setPendiente(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn--danger" disabled={!comentario.trim() || enviando}>
                {pendiente.label}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
