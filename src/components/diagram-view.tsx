"use client";

import React from "react";
import type { RawParticipant, RawMessage } from "@/lib/diagram-parser";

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

interface DiagramViewProps {
  participants: RawParticipant[];
  messages: RawMessage[];
  svgRef: React.RefObject<SVGSVGElement>;
}

export function DiagramView({
  participants: rawParticipants,
  messages,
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
    (messages.length + 1) * MESSAGE_V_GAP +
    LIFELINE_BOTTOM_PADDING;
  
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
          markerUnits="userSpaceOnUse" // Changed for consistent arrow size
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
               {/* Outer rect for border */}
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
               {/* Inner rect for background and inset effect */}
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
                y={PARTICIPANT_BOX_HEIGHT / 2 + 1} // +1 for better vertical centering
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
      
      {/* Messages */}
      <g className="messages">
        {messages.map((msg, i) => {
          const fromPos = participantPositions.get(msg.from);
          const toPos = participantPositions.get(msg.to);
          if (!fromPos || !toPos) return null;

          const y = PARTICIPANT_BOX_HEIGHT + LIFELINE_TOP_MARGIN + (i + 1) * MESSAGE_V_GAP;
          const isRightToLeft = fromPos.index > toPos.index;
          
          // Adjust start/end points to not overlap lifelines
          const startX = fromPos.x;
          const endX = toPos.x + (isRightToLeft ? ARROW_HEAD_SIZE : -ARROW_HEAD_SIZE);


          const textAnchor = "middle";
          const textX = startX + (endX - startX) / 2;
          
          return (
            <g key={i} aria-label={`Message from ${msg.from} to ${msg.to}: ${msg.label}`}>
              <line
                x1={startX}
                y1={y}
                x2={endX}
                y2={y}
                className={ msg.isDashed ? "stroke-accent" : "stroke-primary" }
                strokeWidth="2.5"
                markerEnd="url(#arrowhead)"
              />
              <text
                x={textX}
                y={y - TEXT_PADDING}
                textAnchor={textAnchor}
                className="fill-foreground text-sm font-medium"
              >
                {msg.label}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
