import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Page, Button } from '../components/ui.jsx';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <Page>
      <div className="scroll center" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ color: 'var(--lime)', marginBottom: 14 }}>
          <Compass size={44} />
        </div>
        <h2 style={{ fontSize: 21 }}>Lost in the vault</h2>
        <p className="muted small" style={{ margin: '8px 0 22px' }}>
          That page doesn't exist. Let's get you back to learning.
        </p>
        <Button onClick={() => navigate('/')}>Back to Home</Button>
      </div>
    </Page>
  );
}
