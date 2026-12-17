import React from "react";
export function Pick({ list, value, on, lock = false }) {
  return (
    <div className="row">
      {list.map((x, i) => (
        <button
          key={i}
          disabled={lock}
          aria-pressed={value === i}
          onClick={() => on(i)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
