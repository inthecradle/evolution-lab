import { STATIONARY_GRADIENT_THRESHOLD } from "../constants";

export type PlaybackControlsProps = {
  running: boolean;
  boundary: boolean;
  time: number;
  gradientNorm: number;
  onToggleRun: () => void;
  onResetTrajectory: () => void;
};

export function PlaybackControls({
  running,
  boundary,
  time,
  gradientNorm,
  onToggleRun,
  onResetTrajectory,
}: PlaybackControlsProps) {
  return (
    <div className="playback-controls" data-testid="playback-controls">
      <div className="playback">
        <button
          className="primary"
          aria-label={running ? "一時停止" : "再生"}
          disabled={boundary}
          onClick={onToggleRun}
        >
          {running ? "Ⅱ 一時停止" : "▶ 再生"}
        </button>
        <button className="secondary" onClick={onResetTrajectory}>
          ↺ 軌跡をリセット
        </button>
        <output data-testid="time">t = {time.toFixed(2)}</output>
      </div>
      <p className="caption">
        再生：CO-EVOLUTION ·
        ż=M∇Fで3変数が同時に動きます。手動変更すると時間と軌跡を初期化します。
      </p>
      {boundary && (
        <p className="warning" role="status">
          表示領域Dの境界で停止しました。∇F=0への収束を意味しません。座標や係数を変更して再開できます。
        </p>
      )}
      {gradientNorm < STATIONARY_GRADIENT_THRESHOLD && (
        <p className="success" role="status">
          STATIONARY SET · ‖∇F‖ &lt; 10⁻⁵（数値的な停留判定）
        </p>
      )}
    </div>
  );
}
