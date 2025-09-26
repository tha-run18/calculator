import React, { useEffect, useMemo, useRef, useState } from "react";

export default function App() {
  const [current, setCurrent] = useState("0");
  const [previous, setPrevious] = useState(null);
  const [operator, setOperator] = useState(null); // "+", "-", "×", "÷"
  const [overwrite, setOverwrite] = useState(false);

  const containerRef = useRef(null);
  const inputRef = useRef(null); // 👈 hidden input to capture keyboard

  const formattedCurrent = useMemo(() => formatNumber(current), [current]);
  const formattedPrevious = useMemo(() => {
    if (!previous) return "";
    return `${formatNumber(previous)} ${operator ?? ""}`.trim();
  }, [previous, operator]);

  // Always keep the hidden input focused so it receives keys
  useEffect(() => {
    focusTrap();
    // if it ever blurs (e.g., click elsewhere), re-focus it
    const onBlur = () => focusTrap();
    const node = inputRef.current;
    node?.addEventListener("blur", onBlur);
    return () => node?.removeEventListener("blur", onBlur);
  }, []);

  function focusTrap() {
    // Delay focus a tick so React can paint first
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function inputDigit(d) {
    setCurrent((prev) => {
      if (overwrite) {
        setOverwrite(false);
        return d;
      }
      if (prev === "0") return d;
      return prev + d;
    });
  }

  function inputDot() {
    setCurrent((prev) => {
      if (overwrite) {
        setOverwrite(false);
        return "0.";
      }
      if (prev.includes(".")) return prev;
      return prev + ".";
    });
  }

  function toggleSign() {
    setCurrent((prev) =>
      prev.startsWith("-") ? prev.slice(1) : prev === "0" ? prev : "-" + prev
    );
  }

  function percent() {
    setCurrent((prev) => {
      const n = parseFloat(prev);
      if (isNaN(n)) return prev;
      return removeTrailingZeros((n / 100).toString());
    });
  }

  function clearAll() {
    setCurrent("0");
    setPrevious(null);
    setOperator(null);
    setOverwrite(false);
  }

  function del() {
    setCurrent((prev) => {
      if (overwrite) {
        setOverwrite(false);
        return "0";
      }
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith("-")))
        return "0";
      return prev.slice(0, -1);
    });
  }

  function chooseOp(op) {
    if (previous == null) {
      setPrevious(current);
      setOperator(op);
      setOverwrite(true);
      return;
    }
    if (!overwrite) {
      const result = compute(previous, current, operator ?? op);
      setPrevious(result);
      setCurrent(result);
      setOperator(op);
      setOverwrite(true);
      return;
    }
    setOperator(op);
  }

  function equals() {
    if (previous == null || operator == null) return;
    const result = compute(previous, current, operator);
    setCurrent(result);
    setPrevious(null);
    setOperator(null);
    setOverwrite(true);
  }

  function compute(aStr, bStr, op) {
    const a = parseFloat(aStr);
    const b = parseFloat(bStr);
    if (isNaN(a) || isNaN(b)) return "0";

    let res;
    switch (op) {
      case "+":
        res = a + b;
        break;
      case "-":
        res = a - b;
        break;
      case "×":
        res = a * b;
        break;
      case "÷":
        if (b === 0) return "∞";
        res = a / b;
        break;
      default:
        res = 0;
    }
    const fixed = parseFloat(res.toFixed(12));
    return removeTrailingZeros(fixed.toString());
  }

  // 🔑 Keyboard handler on the hidden input (covers top row + numpad)
  function handleKeyDown(e) {
    const { key, code } = e;

    // Digits (top row, or explicit numpad codes)
    if (/^[0-9]$/.test(key)) {
      e.preventDefault();
      inputDigit(key);
      return;
    }
    if (/^Numpad[0-9]$/.test(code)) {
      e.preventDefault();
      inputDigit(code.replace("Numpad", ""));
      return;
    }

    // Decimal
    if (key === "." || code === "NumpadDecimal") {
      e.preventDefault();
      inputDot();
      return;
    }

    // Operators
    if (key === "+" || code === "NumpadAdd") {
      e.preventDefault();
      chooseOp("+");
      return;
    }
    if (key === "-" || code === "NumpadSubtract") {
      e.preventDefault();
      chooseOp("-");
      return;
    }
    if (key === "*" || code === "NumpadMultiply") {
      e.preventDefault();
      chooseOp("×");
      return;
    }
    if (key === "/" || code === "NumpadDivide") {
      e.preventDefault();
      chooseOp("÷");
      return;
    }

    // Equals / Enter
    if (key === "Enter" || key === "=") {
      e.preventDefault();
      equals();
      return;
    }

    // Delete/Backspace
    if (key === "Backspace" || key === "Delete") {
      e.preventDefault();
      del();
      return;
    }

    // Clear / Percent
    if (key.toLowerCase() === "c") {
      e.preventDefault();
      clearAll();
      return;
    }
    if (key === "%") {
      e.preventDefault();
      percent();
      return;
    }
  }

  return (
    <div
      ref={containerRef}
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(#0f172a, #1f2937)",
        color: "#e5e7eb",
        padding: 16,
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        position: "relative",
      }}
    >
      {/* 🔒 Hidden input to capture all keystrokes */}
      <input
        ref={inputRef}
        onKeyDown={handleKeyDown}
        // Keep value empty; we only need the events
        value=""
        onChange={() => {}}
        aria-hidden="true"
        // Visually hidden but focusable
        style={{
          position: "absolute",
          opacity: 0,
          pointerEvents: "none",
          width: 1,
          height: 1,
          left: -9999,
          top: -9999,
        }}
      />

      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ marginBottom: 12, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: 0 }}>
            Calculator
          </h1>
          <p style={{ margin: 0, fontSize: 12, color: "#94a3b8" }}>
            Keyboard friendly • No eval • Pretty formatting
          </p>
        </div>

        <div
          style={{
            borderRadius: 16,
            background: "rgba(15,23,42,0.6)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {/* Display */}
          <div style={{ padding: "16px 16px 0" }}>
            <div
              style={{
                minHeight: 28,
                textAlign: "right",
                color: "#94a3b8",
                fontSize: 12,
              }}
            >
              {formattedPrevious}
            </div>
            <div
              style={{
                textAlign: "right",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 36,
                fontWeight: 700,
                padding: "8px 0 12px",
                wordBreak: "break-word",
              }}
              aria-live="polite"
            >
              {formattedCurrent}
            </div>
          </div>

          {/* Keypad */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 8,
              padding: 12,
              background: "rgba(30,41,59,0.4)",
            }}
          >
            <Key label="C" onClick={clearAll} variant="muted" />
            <Key label="±" onClick={toggleSign} variant="muted" />
            <Key label="%" onClick={percent} variant="muted" />
            <Key label="÷" onClick={() => chooseOp("÷")} variant="accent" />

            {["7", "8", "9"].map((n) => (
              <Key key={n} label={n} onClick={() => inputDigit(n)} />
            ))}
            <Key label="×" onClick={() => chooseOp("×")} variant="accent" />

            {["4", "5", "6"].map((n) => (
              <Key key={n} label={n} onClick={() => inputDigit(n)} />
            ))}
            <Key label="-" onClick={() => chooseOp("-")} variant="accent" />

            {["1", "2", "3"].map((n) => (
              <Key key={n} label={n} onClick={() => inputDigit(n)} />
            ))}
            <Key label="+" onClick={() => chooseOp("+")} variant="accent" />

            <Key label="⌫" onClick={del} variant="muted" />
            <Key label="0" onClick={() => inputDigit("0")} />
            <Key label="." onClick={inputDot} />
            <Key label="=" onClick={equals} variant="primary" />
          </div>
        </div>

        <div style={{ marginTop: 8, fontSize: 12, color: "#94a3b8" }}>
          <b style={{ color: "#cbd5e1" }}>Tips:</b> Use your keyboard: digits,
          ".", + - * /, Enter, Backspace, C, and % all work.
        </div>
      </div>
    </div>
  );
}

function Key({ label, onClick, variant = "default" }) {
  const base = {
    userSelect: "none",
    borderRadius: 12,
    padding: "14px 0",
    fontSize: 18,
    fontWeight: 600,
    boxShadow: "0 4px 10px rgba(0,0,0,0.25)",
    transition: "transform 0.05s ease",
    outline: "none",
    border: "1px solid rgba(255,255,255,0.1)",
  };
  const variants = {
    default: { background: "rgba(71,85,105,0.7)", color: "#f8fafc" },
    primary: { background: "#10b981", color: "white" },
    accent: { background: "#6366f1", color: "white" },
    muted: { background: "rgba(100,116,139,0.7)", color: "#f8fafc" },
  };
  const style = { ...base, ...variants[variant] };
  return (
    <button type="button" aria-label={`key ${label}`} style={style} onClick={onClick}>
      {label}
    </button>
  );
}

function formatNumber(value) {
  if (value === "∞") return "∞";
  const negative = value.startsWith("-");
  const raw = negative ? value.slice(1) : value;
  const [intPart, decPart] = raw.split(".");
  const intFormatted = Number(intPart || "0").toLocaleString(undefined, {
    maximumFractionDigits: 0,
  });
  const recombined =
    decPart != null && decPart !== "" ? `${intFormatted}.${decPart}` : intFormatted;
  return negative ? `-${recombined}` : recombined;
}

function removeTrailingZeros(val) {
  if (!val.includes(".")) return val;
  return val.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
}
