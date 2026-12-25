import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type ModalProps = Readonly<{
  eyebrow: string;
  title: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}>;

/** Render it only while it is open: the native dialog handles focus and Esc. */
export function Modal({ eyebrow, title, className = "", onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`modal-content ${className}`}
      aria-labelledby="modal-title"
      onClose={onClose}
      // Closes on a click outside, where the browser supports it.
      {...{ closedby: "any" }}
    >
      <div className="modal-header">
        <div>
          <p className="modal-eyebrow">{eyebrow}</p>
          <h2 id="modal-title" className="modal-title">
            {title}
          </h2>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
