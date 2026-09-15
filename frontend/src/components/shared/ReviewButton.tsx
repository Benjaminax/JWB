import React from "react";
import { Rocket } from "lucide-react";

interface ReviewButtonProps {
  onClick?: () => void;
  isDark?: boolean;
}

const css = `
  .jwb-review-btn {
    font-size: 13px;
    font-weight: 600;
    background: transparent;
    border: none;
    padding: 0.55em 1em;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    position: relative;
    transition: color 0.5s ease;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: inherit;
  }

  /* Bottom underline that sweeps left → right */
  .jwb-review-btn::before {
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2px;
    width: 0;
    background-color: currentColor;
    transition: width 0.45s ease;
  }

  /* Full-height fill that wipes up after underline */
  .jwb-review-btn::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    height: 0;
    width: 100%;
    background-color: currentColor;
    opacity: 0.08;
    transition: height 0.4s ease;
    z-index: 0;
  }

  .jwb-review-btn:hover::before {
    width: 100%;
  }

  .jwb-review-btn:hover::after {
    height: 100%;
    transition-delay: 0.35s;
  }

  .jwb-review-btn > * {
    position: relative;
    z-index: 1;
  }

  /* Dark variant */
  .jwb-review-btn.dark {
    color: rgba(255,255,255,0.85);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 8px;
  }
  .jwb-review-btn.dark:hover {
    color: #ffffff;
  }
  .jwb-review-btn.dark::before,
  .jwb-review-btn.dark::after {
    background-color: #ffffff;
  }
  .jwb-review-btn.dark::after {
    opacity: 0.06;
  }

  /* Light variant */
  .jwb-review-btn.light {
    color: #374151;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    background-color: #f3f4f6;
  }
  .jwb-review-btn.light:hover {
    color: #000000;
  }
  .jwb-review-btn.light::before,
  .jwb-review-btn.light::after {
    background-color: #000000;
  }
  .jwb-review-btn.light::after {
    opacity: 0.07;
    background-color: #000000;
  }
`;

export const ReviewButton: React.FC<ReviewButtonProps> = ({ onClick, isDark = true }) => {
  return (
    <>
      <style>{css}</style>
      <button
        type="button"
        className={`jwb-review-btn ${isDark ? "dark" : "light"}`}
        onClick={onClick}
      >
        <Rocket size={14} />
        Review
      </button>
    </>
  );
};

export default ReviewButton;
