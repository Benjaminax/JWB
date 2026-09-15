import React from "react";

interface AnimatedDeleteButtonProps {
  onClick: () => void;
  title?: string;
}

export function AnimatedDeleteButton({ onClick, title = "Delete" }: AnimatedDeleteButtonProps) {
  return (
    <>
      <style>{`
        .adb-btn {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          background-color: rgb(20, 20, 20);
          border: none;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0px 0px 20px rgba(0, 0, 0, 0.164);
          cursor: pointer;
          transition: width 0.3s, border-radius 0.3s, background-color 0.3s;
          overflow: hidden;
          position: relative;
          flex-shrink: 0;
        }
        .adb-btn:hover {
          width: 140px;
          border-radius: 50px;
          background-color: rgb(255, 69, 69);
        }
        .adb-icon {
          width: 12px;
          transition: width 0.3s, transform 0.3s;
          flex-shrink: 0;
        }
        .adb-icon path {
          fill: white;
        }
        .adb-btn:hover .adb-icon {
          width: 50px;
          transform: translateY(60%);
        }
        .adb-btn::before {
          position: absolute;
          top: -20px;
          content: "Delete";
          color: white;
          transition: font-size 0.3s, transform 0.3s;
          font-size: 2px;
          pointer-events: none;
          white-space: nowrap;
        }
        .adb-btn:hover::before {
          font-size: 13px;
          opacity: 1;
          transform: translateY(30px);
        }
      `}</style>
      <button className="adb-btn" onClick={onClick} title={title} type="button">
        <svg viewBox="0 0 448 512" className="adb-icon">
          <path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z" />
        </svg>
      </button>
    </>
  );
}
