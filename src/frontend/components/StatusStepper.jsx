import { Fragment } from 'react';
import { LAUNCH_STATUSES, STATUS_LABELS } from '../../shared/schemas.js';

export function StatusStepper({ status }) {
  const actual = LAUNCH_STATUSES.indexOf(status);

  return (
    <div className="stepper" role="img" aria-label={`Status: ${STATUS_LABELS[status]}`}>
      {LAUNCH_STATUSES.map((paso, indice) => {
        const estado = indice < actual ? 'done' : indice === actual ? 'current' : 'pending';

        return (
          <Fragment key={paso}>
            {indice > 0 && <div className="stepper__bar" data-done={indice <= actual} />}
            <div className="stepper__step" data-state={estado}>
              <div className="stepper__mark">{estado === 'done' ? '✓' : ''}</div>
              <span className="stepper__label">{STATUS_LABELS[paso]}</span>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
