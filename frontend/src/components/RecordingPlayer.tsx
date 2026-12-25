import { toPublicUrl } from "../api";
import { transcriptTrack } from "../lib/captions";

type RecordingPlayerProps = Readonly<{ audioPath: string; transcript: string }>;

export function RecordingPlayer({ audioPath, transcript }: RecordingPlayerProps) {
  return (
    <audio className="speaking-audio" controls src={toPublicUrl(audioPath)}>
      <track kind="captions" srcLang="en" label="Transcript" src={transcriptTrack(transcript)} />
    </audio>
  );
}
