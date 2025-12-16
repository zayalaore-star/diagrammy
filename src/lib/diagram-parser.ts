export interface RawParticipant {
  id: string;
  name: string;
}

export interface RawMessage {
  from: string;
  to: string;
  label: string;
  isDashed: boolean;
}

export interface ParsedDiagramData {
  participants: RawParticipant[];
  messages: RawMessage[];
  errors: string[];
}

const participantRegex = /^\s*participant\s+([a-zA-Z0-9_]+)(?:\s+as\s+"([^"]+)")?\s*$/;
const messageRegex = /^\s*([a-zA-Z0-9_]+)\s*(-{1,2}>)\s*([a-zA-Z0-9_]+)\s*:\s*(.*)$/; // Allow empty message label

export function parseDiagramText(text: string): ParsedDiagramData {
  const lines = text.split("\n");
  const participants: RawParticipant[] = [];
  const messages: RawMessage[] = [];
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

      messages.push({
        from,
        to,
        label: label.trim(),
        isDashed: arrow === "-->",
      });
    } else {
      errors.push(`Line ${index + 1}: Invalid syntax: "${trimmedLine}"`);
    }
  });
  
  return { participants, messages, errors };
}
