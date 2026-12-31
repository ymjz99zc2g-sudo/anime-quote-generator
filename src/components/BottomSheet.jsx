import { Drawer } from 'vaul';

export function Sheet({ open, onClose, title, children }) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose?.();
      }}
      shouldScaleBackground={false}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="sheet-overlay" />
        <Drawer.Content className="sheet">
          <div className="grab" />
          {title && <h3>{title}</h3>}
          {children}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function SheetOption({ active, onClick, children }) {
  return (
    <button className={`opt ${active ? 'active' : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}
