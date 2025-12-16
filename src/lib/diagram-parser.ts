export interface RawParticipant {
  id: string;
  name: string;
}

export interface RawMessage {
  from: string;
  to: string;
  label: string;
  isDashed: boolean;
  type: 'message';
}

export interface Activation {
    participant: string;
    type: 'activate' | 'deactivate';
}

export interface Note {
  participant: string;
  position: 'left of' | 'right of' | 'over';
  label: string;
  type: 'note';
}

export type DiagramEvent = RawMessage | Activation | Note;

export interface ParsedDiagramData {
  participants: RawParticipant[];
  events: DiagramEvent[];
  errors: string[];
}

const participantRegex = /^\s*participant\s+([a-zA-Z0-9_]+)(?:\s+as\s+"([^"]+)")?\s*$/;
const messageRegex = /^\s*([a-zA-Z0-9_]+)\s*(-{1,2}>)\s*([a-zA-Z0-9_]+)\s*:\s*(.*)$/;
const activationRegex = /^\s*(activate|deactivate)\s+([a-zA-Z0-9_]+)\s*$/;
const noteRegex = /^\s*note\s+(left of|right of|over)\s+([a-zA-Z0-9_]+)\s*:\s*(.*)$/;


export function parseDiagramText(text: string): ParsedDiagramData {
  const lines = text.split("\n");
  const participants: RawParticipant[] = [];
  const events: DiagramEvent[] = [];
  const errors: string[] = [];
  const participantIds = new Set<string>();

  // First pass: find all participants
  lines.forEach((line, index) => {
    const participantMatch = line.match(participantRegex);
    if (participantMatch) {
      const id = participantMatch[1];
      const name = participantMatch[2] || id;
      if (participantIds.has(id)) {
        errors.push(`Line ${index + 1}: Duplicate participant ID "${id}".`);
      } else {
        participants.push({ id, name });
        participantIds.add(id);
      }
    }
  });

  // Second pass: find all messages and other syntax
  lines.forEach((line, index) => {
    const trimmedLine = line.trim();
    if (trimmedLine === "" || trimmedLine.startsWith("participant")) {
      return; // Skip empty lines and participant declarations
    }
    
    const messageMatch = trimmedLine.match(messageRegex);
    if (messageMatch) {
      const [, from, arrow, to, label] = messageMatch;

      if (!participantIds.has(from)) {
        errors.push(`Line ${index + 1}: Sender participant "${from}" is not defined.`);
      }
      if (!participantIds.has(to)) {
        errors.push(`Line ${index + 1}: Receiver participant "${to}" is not defined.`);
      }

      events.push({
        type: 'message',
        from,
        to,
        label: label.trim(),
        isDashed: arrow === "-->",
      });
      return;
    }
    
    const activationMatch = trimmedLine.match(activationRegex);
    if (activationMatch) {
        const [, type, participant] = activationMatch;
        if (!participantIds.has(participant)) {
            errors.push(`Line ${index + 1}: Participant "${participant}" for activation is not defined.`);
        }
        events.push({
            type: type as 'activate' | 'deactivate',
            participant,
        });
        return;
    }
    
    const noteMatch = trimmedLine.match(noteRegex);
    if (noteMatch) {
        const [, position, participant, label] = noteMatch;
        if (!participantIds.has(participant)) {
            errors.push(`Line ${index + 1}: Participant "${participant}" for note is not defined.`);
        }
        events.push({
            type: 'note',
            position: position as 'left of' | 'right of' | 'over',
            participant,
            label: label.trim(),
        });
        return;
    }

    errors.push(`Line ${index + 1}: Invalid syntax: "${trimmedLine}"`);
  });
  
  return { participants, events, errors };
}
