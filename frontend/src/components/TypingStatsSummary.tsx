import type { TypingStatsPayload } from '../types/typingStats';

interface TypingStatsSummaryProps {
  stats: TypingStatsPayload;
}

function formatTimer(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function TypingStatsSummary({ stats }: Readonly<TypingStatsSummaryProps>) {
  return (
    <div className="typing-stats-summary">
      <div className="typing-stats-grid">
        <div className="typing-stat-item">
          <span className="typing-stat-label">Net WPM</span>
          <span className="typing-stat-value">{stats.netWpm}</span>
        </div>
        <div className="typing-stat-item">
          <span className="typing-stat-label">Wall-clock WPM</span>
          <span className="typing-stat-value">{stats.wallClockWpm}</span>
        </div>
        <div className="typing-stat-item">
          <span className="typing-stat-label">Peak WPM</span>
          <span className="typing-stat-value">{stats.peakWpm}</span>
        </div>
        <div className="typing-stat-item">
          <span className="typing-stat-label">Flow ratio</span>
          <span className="typing-stat-value">{Math.round(stats.flowRatio * 100)}%</span>
        </div>
        <div className="typing-stat-item">
          <span className="typing-stat-label">Pauses</span>
          <span className="typing-stat-value">{stats.pauseCount}</span>
        </div>
        <div className="typing-stat-item">
          <span className="typing-stat-label">Active time</span>
          <span className="typing-stat-value">{stats.activeSeconds}s</span>
        </div>
        {stats.timerRemainingSeconds != null && (
          <div className="typing-stat-item">
            <span className="typing-stat-label">Timer at submit</span>
            <span className="typing-stat-value">{formatTimer(stats.timerRemainingSeconds)}</span>
          </div>
        )}
      </div>

      {(stats.pauses.length > 0 || stats.bursts.length > 0) && (
        <div className="typing-segments">
          {stats.pauses.length > 0 && (
            <div>
              <h5 className="typing-segments-title">Pauses</h5>
              <ul className="typing-segments-list">
                {stats.pauses.map((pause) => (
                  <li key={`${pause.start}-${pause.end}`}>
                    {pause.start}s – {pause.end}s ({Math.round(pause.durationMs / 1000)}s)
                  </li>
                ))}
              </ul>
            </div>
          )}
          {stats.bursts.length > 0 && (
            <div>
              <h5 className="typing-segments-title">Bursts</h5>
              <ul className="typing-segments-list">
                {stats.bursts.map((burst) => (
                  <li key={`${burst.start}-${burst.end}`}>
                    {burst.start}s – {burst.end}s · {Math.round(burst.avgWpm)} WPM · {burst.wordCount}{' '}
                    words
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
