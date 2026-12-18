export type SliderProps = {
  label: string;
  value: number;
  onChange: (n: number) => void;
  max?: number;
  min?: number;
  step?: number;
  suffix?: string;
};

export function Slider({
  label,
  value,
  onChange,
  max = 1,
  min = 0,
  step = 0.01,
  suffix = "",
}: SliderProps) {
  return (
    <label className="slider">
      <span>
        {label}
        <output>
          {value.toFixed(2)}
          {suffix}
        </output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
