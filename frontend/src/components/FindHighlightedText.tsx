import type { RefObject } from "react";
import { withOffsets } from "../lib/segmentOffsets";
import type { TextHighlightSegment } from "../lib/writingTextHighlight";

type FindHighlightedTextProps = {
  segments: TextHighlightSegment[];
  className?: string;
  activeMarkRef?: RefObject<HTMLElement | null>;
};

export function FindHighlightedText({
  segments,
  className,
  activeMarkRef,
}: Readonly<FindHighlightedTextProps>) {
  return (
    <span className={className}>
      {withOffsets(segments).map(({ segment, offset }) => {
        if (segment.variant === "plain") {
          return <span key={offset}>{segment.text}</span>;
        }

        return (
          <mark
            key={offset}
            ref={segment.variant === "active-match" ? activeMarkRef : undefined}
            className={
              segment.variant === "active-match" ? "is-active-match" : undefined
            }
          >
            {segment.text}
          </mark>
        );
      })}
    </span>
  );
}
