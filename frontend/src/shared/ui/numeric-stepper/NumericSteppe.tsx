import { ArrowIcon } from "../icons/ArrowIcon";
import "./NumericStepper.css";

interface NumericStepperProps {
  value: string;
  onChange: (value: string) => void;
  min: number;
  step: number | "any";
  stepAmount: number;
  ariaLabel: string;
  increaseLabel: string;
  decreaseLabel: string;
  placeholder?: string;
  required?: boolean;
}

export function NumericStepper({
  value,
  onChange,
  min,
  step,
  stepAmount,
  ariaLabel,
  increaseLabel,
  decreaseLabel,
  placeholder,
  required = false,
}: NumericStepperProps) {
  const numericValue = Number(value);
  const hasValue = value.trim() !== "" && Number.isFinite(numericValue);

  const changeBy = (direction: -1 | 1) => {
    const current = hasValue ? numericValue : min;
    const next = Math.max(min, current + stepAmount * direction);
    onChange(String(Number(next.toFixed(6))));
  };

  return (
    <div className="shared-number-stepper">
      <input
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        required={required}
      />
      <div className="shared-number-stepper-buttons">
        <button type="button" onClick={() => changeBy(1)} aria-label={increaseLabel}>
          <ArrowIcon direction="up" size={13} />
        </button>
        <button
          type="button"
          onClick={() => changeBy(-1)}
          disabled={hasValue && numericValue <= min}
          aria-label={decreaseLabel}
        >
          <ArrowIcon direction="down" size={13} />
        </button>
      </div>
    </div>
  );
}
