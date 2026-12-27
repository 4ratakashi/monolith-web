"use client";

import type { CSSProperties, FocusEvent } from "react";
import type { MegaMenuPanelProps } from "./Navbar.types";
import styles from "./MegaMenuPanel.module.css";

export function MegaMenuPanel({
  id,
  isOpen,
  onClose,
  columns,
  ariaLabel,
  topOffset = "60px",
  onMouseEnter,
  onMouseLeave,
  onBlurCapture,
}: MegaMenuPanelProps & {
  onBlurCapture?: (event: FocusEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      id={id}
      className={styles.root}
      data-open={isOpen ? "true" : "false"}
      inert={!isOpen || undefined}
      style={{ "--mega-top": topOffset } as CSSProperties}
    >
      <div
        className={styles.scrim}
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        role="region"
        aria-label={ariaLabel}
        className={styles.panelOuter}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onBlurCapture={onBlurCapture}
      >
        <div className={styles.rail}>
          {columns.map((content, index) => (
            <div key={index} className={styles.column}>
              {content}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
