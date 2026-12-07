import { useEffect, useState } from "react";

type Props = { label: string; max?: number };

export function Counter({ label, max = 10 }: Props) {
  const [n, setN] = useState(0);

  // Effects run after render; check the Console pane below the preview
  useEffect(() => {
    if (n > 0) console.log(`${label}: ${n}`);
    if (n === max) console.warn("That's probably enough.");
  }, [n]);

  return (
    <div className="counter">
      <span>{label}</span>
      <button onClick={() => setN(Math.max(0, n - 1))}>−</button>
      <output>{n}</output>
      <button onClick={() => setN(Math.min(max, n + 1))}>+</button>
    </div>
  );
}
