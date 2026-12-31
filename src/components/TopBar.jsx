import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TopBar({ title, backTo, right }) {
  const navigate = useNavigate();
  const goBack = () => {
    if (backTo) navigate(backTo);
    else if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };
  return (
    <div className="topbar">
      <button className="icon-btn" onClick={goBack} aria-label="Back">
        <ChevronLeft size={21} />
      </button>
      <div className="title">{title}</div>
      {right ? <div style={{ display: 'flex', gap: 8, flex: 'none' }}>{right}</div> : <div className="spacer" />}
    </div>
  );
}
