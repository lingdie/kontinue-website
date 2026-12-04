import LZString from 'lz-string';

const payload = /\bvar ___ = '([A-Za-z0-9+/=]+)'/;

export function readExport(html) {
  const match = html.match(payload);
  if (!match) throw Error('Unrecognized Ilograph export');
  return JSON.parse(LZString.decompressFromBase64(match[1]));
}

export function sequenceParticipants(sequence, ids = new Set()) {
  if (sequence.start) ids.add(sequence.start);
  for (const step of sequence.steps) {
    if (step.to) ids.add(step.to);
    if (step.toAndBack) ids.add(step.toAndBack);
    if (step.subSequence) sequenceParticipants(step.subSequence, ids);
  }
  return [...ids];
}

// The translated export has localized steps but retains the English participant
// index. Ilograph uses that index to include nodes and their containment groups.
export function repairTranslatedExport(html) {
  const model = readExport(html);
  for (const view of model.perspectives.filter(v => v.sequence)) {
    const participants = sequenceParticipants(view.sequence);
    if (view.relations.length !== participants.length ||
        view.relations.some(r => r.from.length !== 1 || r.to || r.via.length)) {
      throw Error('Unexpected participant index in ' + view.name);
    }
    view.relations.forEach((relation, i) => { relation.from = [participants[i]]; });
  }
  const encoded = LZString.compressToBase64(JSON.stringify(model));
  return html.replace(payload, () => "var ___ = '" + encoded + "'");
}
