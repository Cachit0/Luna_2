import {
  eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday,
  startOfMonth, startOfWeek,
} from 'date-fns';
import { enUS } from 'date-fns/locale';

const DIAS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_CHIPS = 3;

export function CalendarGrid({ month, byDay, onSelectDay, onSelectLaunch }) {
  const dias = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });

  return (
    <div className="calendar">
      {DIAS.map((dia) => (
        <div key={dia} className="calendar__dow">{dia}</div>
      ))}

      {dias.map((dia) => {
        const clave = format(dia, 'yyyy-MM-dd');
        const lanzamientos = byDay[clave] ?? [];
        const fuera = !isSameMonth(dia, month);

        return (
          <div
            key={clave}
            className="calendar__cell"
            data-outside={fuera}
            data-today={isToday(dia)}
            role="button"
            tabIndex={0}
            // Clicking an empty day opens the form with that date already set
            onClick={() => onSelectDay(clave)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelectDay(clave);
              }
            }}
            aria-label={`${format(dia, "MMMM d", { locale: enUS })}, ${lanzamientos.length} launches`}
          >
            <span className="calendar__daynum">{format(dia, 'd')}</span>

            <div>
              {lanzamientos.slice(0, MAX_CHIPS).map((launch) => (
                <button
                  key={launch.id}
                  type="button"
                  className={`chip chip--${launch.status}`}
                  title={`${launch.name} · ${launch.market}`}
                  onClick={(event) => {
                    event.stopPropagation(); // don't also open the day's form
                    onSelectLaunch(launch.id);
                  }}
                >
                  {launch.name}
                </button>
              ))}

              {lanzamientos.length > MAX_CHIPS && (
                <span className="small faint">+{lanzamientos.length - MAX_CHIPS} more</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
