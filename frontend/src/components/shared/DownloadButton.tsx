import React from "react";

interface DownloadButtonProps {
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

const css = `
  .jwb-download-button {
    position: relative;
    border-width: 0;
    color: white;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    border-radius: 4px;
    background: transparent;
    padding: 0;
    font-family: inherit;
    overflow: hidden;
  }
  .jwb-download-button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    pointer-events: none;
  }

  /* Front face — dark card with doc icon + label */
  .jwb-dl-docs {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 36px;
    padding: 0 14px;
    border-radius: 4px;
    background-color: #242a35;
    border: solid 1px rgba(232,232,232,0.18);
    transition: transform 0.45s cubic-bezier(0.77, 0, 0.175, 1);
    white-space: nowrap;
    z-index: 2;
  }
  .jwb-download-button:hover:not(:disabled) .jwb-dl-docs {
    transform: translateY(-110%);
  }

  /* Back face — primary black arrow, starts below, slides up on hover */
  .jwb-dl-arrow {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    background-color: #000000;
    border: solid 1px rgba(255,255,255,0.12);
    transform: translateY(110%);
    transition: transform 0.45s cubic-bezier(0.77, 0, 0.175, 1);
    z-index: 1;
  }
  .jwb-download-button:hover:not(:disabled) .jwb-dl-arrow {
    transform: translateY(0%);
  }

  /* Bounce the arrow SVG paths */
  .jwb-dl-arrow svg polyline,
  .jwb-dl-arrow svg line {
    animation: jwb-dl-bounce 1s ease-in-out infinite;
  }
  @keyframes jwb-dl-bounce {
    0%, 100% { transform: translateY(0); }
    50%       { transform: translateY(-20%); }
  }

  /* Hover shadow */
  .jwb-download-button:hover:not(:disabled) {
    box-shadow:
      rgba(0,0,0,0.25) 0px 24px 40px,
      rgba(0,0,0,0.12) 0px 4px 6px,
      rgba(0,0,0,0.09) 0px -3px 5px;
  }
`;

export const DownloadButton: React.FC<DownloadButtonProps> = ({
  onClick,
  disabled,
  label = "Export PDF",
  className,
}) => {
  return (
    <div className={className} style={{ display: "inline-block" }}>
      <style>{css}</style>
      <button
        className="jwb-download-button"
        onClick={onClick}
        disabled={disabled}
        type="button"
      >
        {/* Front face */}
        <div className="jwb-dl-docs">
          <svg
            viewBox="0 0 24 24"
            width={15}
            height={15}
            stroke="currentColor"
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1={16} y1={13} x2={8} y2={13} />
            <line x1={16} y1={17} x2={8} y2={17} />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          {label}
        </div>

        {/* Back face — green download arrow */}
        <div className="jwb-dl-arrow">
          <svg
            viewBox="0 0 24 24"
            width={20}
            height={20}
            stroke="white"
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1={12} y1={15} x2={12} y2={3} />
          </svg>
        </div>
      </button>
    </div>
  );
};

export default DownloadButton;
