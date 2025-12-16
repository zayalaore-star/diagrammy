"use client";

import React from "react";
import type { RawParticipant, DiagramEvent } from "@/lib/diagram-parser";

// --- Layout Constants ---
const PARTICIPANT_BOX_WIDTH = 140;
const PARTICIPANT_BOX_HEIGHT = 60;
const PARTICIPANT_H_GAP = 60;
const MESSAGE_V_GAP = 60;
const LIFELINE_TOP_MARGIN = 20;
const LIFELINE_BOTTOM_PADDING = 30;
const ARROW_HEAD_SIZE = 10;
const TEXT_PADDING = 10;
const CARD_INSET = 4;
const ACTIVATION_BOX_WIDTH = 12;
const NOTE_WIDTH = 120;
const NOTE_H_MARGIN = 20;

interface DiagramViewProps {
  participants: RawParticipant[];
  events: DiagramEvent[];
  svgRef: React.RefObject<SVGSVGElement>;
}

export function DiagramView({
  participants: rawParticipants,
  events,
  svgRef,
}: DiagramViewProps) {
  if (rawParticipants.length === 0) {
    return null;
  }

  // --- Position Calculation ---
  const participantPositions = new Map<string, { x: number; index: number }>();
  rawParticipants.forEach((p, i) => {
    participantPositions.set(p.id, {
      x: i * (PARTICIPANT_BOX_WIDTH + PARTICIPANT_H_GAP) + PARTICIPANT_BOX_WIDTH / 2,
      index: i,
    });
  });
  
  const totalDiagramWidth =
    rawParticipants.length * PARTICIPANT_BOX_WIDTH +
    (rawParticipants.length - 1) * PARTICIPANT_H_GAP;

  const totalDiagramHeight =
    PARTICIPANT_BOX_HEIGHT +
    LIFELINE_TOP_MARGIN +
    (events.length + 1) * MESSAGE_V_GAP +
    LIFELINE_BOTTOM_PADDING;

  // --- Activation Calculation ---
  const activationLevels: { [key: string]: number } = {};
  const activationBoxes: React.ReactNode[] = [];
  const activationStarts: { [key: string]: { [key: number]: number } } = {};

  rawParticipants.forEach(p => {
    activationLevels[p.id] = 0;
    activationStarts[p.id] = {};
  });

  events.forEach((event, i) => {
    const y = PARTICIPANT_BOX_HEIGHT + LIFELINE_TOP_MARGIN + (i + 1) * MESSAGE_V_GAP;
    
    if (event.type === 'activate') {
      const currentLevel = activationLevels[event.participant] || 0;
      activationStarts[event.participant][currentLevel] = y;
      activationLevels[event.participant]++;
    } else if (event.type === 'deactivate') {
      const newLevel = Math.max(0, (activationLevels[event.participant] || 0) - 1);
      const startY = activationStarts[event.participant][newLevel];
      
      if (startY !== undefined) {
        const pos = participantPositions.get(event.participant);
        if (pos) {
            const x = pos.x - (ACTIVATION_BOX_WIDTH / 2) + newLevel * (ACTIVATION_BOX_WIDTH / 2);
            activationBoxes.push(
                <rect
                    key={`activation-${i}`}
                    x={x}
                    y={startY}
                    width={ACTIVATION_BOX_WIDTH}
                    height={y - startY}
                    rx="2"
                    ry="2"
                    className="fill-secondary stroke-border"
                    strokeWidth="1.5"
                />
            );
        }
        delete activationStarts[event.participant][newLevel];
      }
      activationLevels[event.participant] = newLevel;
    }
  });
  
  // Helper to wrap text
  const wrapText = (text: string, maxWidth: number, fontSize: number): string[] => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    const measureWidth = (str: string) => {
        // This is an approximation. A more accurate way would be to render to a hidden canvas.
        return str.length * fontSize * 0.6;
    }

    words.forEach(word => {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (measureWidth(testLine) > maxWidth) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    });
    lines.push(currentLine);
    return lines;
  };

  return (
    <svg
      ref={svgRef}
      width={totalDiagramWidth}
      height={totalDiagramHeight}
      className="font-sans"
      aria-label="Sequence diagram"
    >
      <defs>
        <marker
          id="arrowhead"
          markerWidth={ARROW_HEAD_SIZE}
          markerHeight={ARROW_HEAD_SIZE * 0.7}
          refX={ARROW_HEAD_SIZE}
          refY={ARROW_HEAD_SIZE * 0.35}
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d={`M0,0 L${ARROW_HEAD_SIZE},${ARROW_HEAD_SIZE * 0.35} L0,${ARROW_HEAD_SIZE * 0.7} z`}
            className="fill-current text-foreground"
          />
        </marker>
        <filter id="dropshadow" height="130%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
          <feOffset dx="1" dy="2" result="offsetblur"/>
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.2"/>
          </feComponentTransfer>
          <feMerge> 
            <feMergeNode/>
            <feMergeNode in="SourceGraphic"/> 
          </feMerge>
        </filter>
      </defs>

      {/* Participants and Lifelines */}
      <g className="participants">
        {rawParticipants.map((p) => {
          const pos = participantPositions.get(p.id);
          if (!pos) return null;
          const x = pos.x - PARTICIPANT_BOX_WIDTH / 2;
          const lifelineX = pos.x;

          return (
            <g key={p.id} aria-label={`Participant ${p.name}`} style={{ filter: 'url(#dropshadow)' }}>
              <rect
                x={x}
                y={0}
                width={PARTICIPANT_BOX_WIDTH}
                height={PARTICIPANT_BOX_HEIGHT}
                rx="12"
                ry="12"
                className="fill-card stroke-border"
                strokeWidth="2.5"
              />
              <rect
                x={x + CARD_INSET}
                y={CARD_INSET}
                width={PARTICIPANT_BOX_WIDTH - CARD_INSET * 2}
                height={PARTICIPANT_BOX_HEIGHT - CARD_INSET * 2}
                rx="8"
                ry="8"
                className="fill-card stroke-border"
                strokeWidth="1"
              />
              <text
                x={lifelineX}
                y={PARTICIPANT_BOX_HEIGHT / 2 + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-card-foreground font-semibold"
                style={{ fontSize: '15px' }}
              >
                {p.name}
              </text>
              <line
                x1={lifelineX}
                y1={PARTICIPANT_BOX_HEIGHT}
                x2={lifelineX}
                y2={totalDiagramHeight}
                className="stroke-border"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            </g>
          );
        })}
      </g>
      
      {/* Messages and Notes */}
      <g className="messages">
        {events.map((event, i) => {
          const y = PARTICIPANT_BOX_HEIGHT + LIFELINE_TOP_MARGIN + (i + 1) * MESSAGE_V_GAP;
          
          if (event.type === 'note') {
            const pos = participantPositions.get(event.participant);
            if (!pos) return null;

            let noteX = 0;
            if (event.position === 'left of') {
              noteX = pos.x - (PARTICIPANT_BOX_WIDTH / 2) - NOTE_H_MARGIN - NOTE_WIDTH;
            } else if (event.position === 'right of') {
              noteX = pos.x + (PARTICIPANT_BOX_WIDTH / 2) + NOTE_H_MARGIN;
            } else { // 'over'
              noteX = pos.x - NOTE_WIDTH / 2;
            }
            
            const wrappedLines = wrapText(event.label, NOTE_WIDTH - 2 * TEXT_PADDING, 13);
            const noteHeight = wrappedLines.length * 16 + 2 * TEXT_PADDING;

            return (
              <g key={i} aria-label={`Note over ${event.participant}: ${event.label}`}>
                <rect
                  x={noteX}
                  y={y - noteHeight / 2}
                  width={NOTE_WIDTH}
                  height={noteHeight}
                  rx="6"
                  ry="6"
                  className="fill-muted stroke-border"
                  strokeWidth="1.5"
                  style={{ filter: 'url(#dropshadow)' }}
                />
                <text
                    x={noteX + TEXT_PADDING}
                    y={y - noteHeight / 2 + TEXT_PADDING}
                    textAnchor="start"
                    className="fill-muted-foreground text-sm font-medium"
                >
                  {wrappedLines.map((line, lineIndex) => (
                      <tspan key={lineIndex} x={noteX + TEXT_PADDING} dy={lineIndex === 0 ? 0 : '1.2em'}>{line}</tspan>
                  ))}
                </text>
              </g>
            );
          }

          if (event.type !== 'message') return null;

          const fromPos = participantPositions.get(event.from);
          const toPos = participantPositions.get(event.to);
          if (!fromPos || !toPos) return null;

          const isRightToLeft = fromPos.index > toPos.index;
          
          let startX = fromPos.x;
          let endX = toPos.x;

          const fromLevel = activationLevels[event.from] || 0;
          const toLevel = activationLevels[event.to] || 0;

          if (event.from === event.to) {
            // Self-message, render as a loop
            const arcStartX = startX + (fromLevel * ACTIVATION_BOX_WIDTH / 2);
            const arcRadius = 20;
            const arcY = y - arcRadius;

            return (
              <g key={i} aria-label={`Message from ${event.from} to ${event.to}: ${event.label}`}>
                  <path 
                      d={`M ${arcStartX} ${y} A ${arcRadius},${arcRadius} 0 0,1 ${arcStartX} ${y + (arcRadius * 2)}`}
                      className={event.isDashed ? "stroke-accent" : "stroke-primary"}
                      strokeWidth="2.5"
                      fill="none"
                      markerEnd="url(#arrowhead)"
                  />
                  <text
                      x={arcStartX + arcRadius + TEXT_PADDING}
                      y={y + arcRadius}
                      textAnchor="start"
                      className="fill-foreground text-sm font-medium"
                  >
                      {event.label}
                  </text>
              </g>
            );

          }

          startX += (isRightToLeft ? -1 : 1) * (fromLevel * ACTIVATION_BOX_WIDTH / 2);
          endX += (isRightToLeft ? 1 : -1) * (toLevel * ACTIVATION_BOX_WIDTH / 2);

          endX += (isRightToLeft ? ARROW_HEAD_SIZE : -ARROW_HEAD_SIZE);
          
          const textAnchor = "middle";
          const textX = startX + (endX - startX) / 2;
          
          return (
            <g key={i} aria-label={`Message from ${event.from} to ${event.to}: ${event.label}`}>
              <line
                x1={startX}
                y1={y}
                x2={endX}
                y2={y}
                className={ event.isDashed ? "stroke-accent" : "stroke-primary" }
                strokeWidth="2.5"
                markerEnd="url(#arrowhead)"
              />
              <text
                x={textX}
                y={y - TEXT_PADDING}
                textAnchor={textAnchor}
                className="fill-foreground text-sm font-medium"
              >
                {event.label}
              </text>
            </g>
          );
        })}
      </g>

      {/* Activations */}
      <g className="activations">
          {activationBoxes}
      </g>
    </svg>
  );
}
