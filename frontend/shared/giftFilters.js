function normalizeWord(word) {
  if (word.length > 4 && word.endsWith('ies')) {
    return `${word.slice(0, -3)}y`;
  }
  if (word.length > 4 && /(ches|shes|xes|zes|sses)$/.test(word)) {
    return word.slice(0, -2);
  }
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

function normalizePhrase(value) {
  return (value.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .map(normalizeWord)
    .join(' ');
}

export function containsDislikedTerm(text, dislikes) {
  const normalizedText = ` ${normalizePhrase(text)} `;
  return dislikes.some((dislike) => {
    const normalizedDislike = normalizePhrase(dislike);
    return normalizedDislike && normalizedText.includes(` ${normalizedDislike} `);
  });
}
