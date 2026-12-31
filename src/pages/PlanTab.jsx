import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Empty } from '../components/ui.jsx';
import MaterialPlan from './MaterialPlan.jsx';

export default function PlanTab() {
  const { data } = useApp();
  const materials = Object.values(data?.materials || {}).sort((a, b) => b.uploadedAt - a.uploadedAt);
  const [sel, setSel] = useState(null);
  const selected = sel || materials[0]?.id;

  return (
    <Page>
      <div className="topbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700 }}>Study plan</div>
          <div className="tiny faint">Your exam countdown, planned</div>
        </div>
      </div>

      {materials.length === 0 ? (
        <Empty
          icon={<CalendarDays size={30} />}
          title="No plan yet"
          sub="Upload a material, then set your exam date and daily study time."
        />
      ) : (
        <>
          <div className="row" style={{ gap: 7, padding: '12px 16px 0', overflowX: 'auto' }}>
            {materials.map((m) => (
              <button
                key={m.id}
                className={`chip ${selected === m.id ? 'lime' : ''}`}
                style={{ flex: 'none', padding: '9px 14px', cursor: 'pointer' }}
                onClick={() => setSel(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
          {selected && <MaterialPlan key={selected} materialId={selected} embedded />}
        </>
      )}
    </Page>
  );
}
