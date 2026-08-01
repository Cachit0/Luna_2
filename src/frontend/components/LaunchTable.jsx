import { useNavigate } from 'react-router-dom';
import { daysUntil, formatDate, relativeDays } from '../lib/dates.js';
import { Avatar, StatusBadge } from './StatusBadge.jsx';

const COLUMNAS = ['Name', 'Date', 'Market', 'Status', 'Assets', 'Owner'];

export function LaunchTable({ launches }) {
  const navigate = useNavigate();

  return (
    <div className="table-wrap">
      <table className="table--responsive">
        <thead>
          <tr>
            {COLUMNAS.map((columna) => <th key={columna}>{columna}</th>)}
          </tr>
        </thead>

        <tbody>
          {launches.map((launch) => {
            // Past date and still not published: the team is behind schedule.
            const retrasado = daysUntil(launch.launch_date) < 0 && launch.status !== 'PUBLISHED';

            return (
              <tr
                key={launch.id}
                onClick={() => navigate(`/launches/${launch.id}`)}
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    navigate(`/launches/${launch.id}`);
                  }
                }}
              >
                <td data-label="Name" className="cell-name">{launch.name}</td>

                <td data-label="Date" className="nowrap">
                  {formatDate(launch.launch_date)}
                  <div className={`small ${retrasado ? 'late' : 'faint'}`}>
                    {retrasado ? `⚠ ${relativeDays(launch.launch_date)}` : relativeDays(launch.launch_date)}
                  </div>
                </td>

                <td data-label="Market">
                  <span className="mono">{launch.market}</span>
                </td>

                <td data-label="Status"><StatusBadge status={launch.status} /></td>

                <td data-label="Assets" className="small muted">{launch.asset_count}</td>

                <td data-label="Owner">
                  <span className="row" style={{ gap: 6 }}>
                    <Avatar user={launch.owner} size={20} />
                    <span className="small nowrap">{launch.owner.name}</span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
