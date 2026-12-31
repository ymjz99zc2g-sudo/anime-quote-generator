import { clamp } from './utils.js';

export function topicMastery(material, topicId) {
  const p = material.progress?.[topicId] || {};
  const t = (material.topics || []).find((x) => x.id === topicId);
  const quizAcc = p.quizTotal > 0 ? p.quizCorrect / p.quizTotal : null;
  const cardRatio = p.cardsTotal > 0 ? p.cardsKnown / p.cardsTotal : null;
  const est = Math.max(6, t?.estMinutes || 10);
  const studyRatio = Math.min(1, (p.studiedMinutes || 0) / est);
  let score = 0;
  let w = 0;
  if (quizAcc !== null) {
    score += quizAcc * 0.55;
    w += 0.55;
  }
  if (cardRatio !== null) {
    score += cardRatio * 0.3;
    w += 0.3;
  }
  score += studyRatio * 0.15;
  w += 0.15;
  return w ? clamp(score / w, 0, 1) : 0;
}

export function statusOf(m) {
  if (m >= 0.85) return 'MASTERED';
  if (m >= 0.65) return 'STRONG';
  if (m >= 0.4) return 'DEVELOPING';
  if (m > 0.02) return 'LEARNING';
  return 'NOT STARTED';
}

export function labelOf(m) {
  if (m >= 0.85) return 'Mastered';
  if (m >= 0.65) return 'Strong';
  if (m >= 0.4) return 'Developing';
  if (m > 0.02) return 'Learning';
  return 'Not studied';
}

export function overallMastery(material) {
  if (!material.topics?.length) return 0;
  const sum = material.topics.reduce((a, t) => a + topicMastery(material, t.id), 0);
  return Math.round((sum / material.topics.length) * 100);
}

export function topicStatuses(material) {
  return (material.topics || []).map((t) => ({
    ...t,
    mastery: topicMastery(material, t.id),
    status: statusOf(topicMastery(material, t.id)),
  }));
}

export function weakTopics(material, limit = 3) {
  return topicStatuses(material)
    .filter((t) => t.mastery < 0.6 && (material.progress?.[t.id]?.quizTotal > 0 || material.progress?.[t.id]?.studiedMinutes > 0))
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, limit);
}

export function nextStudyTopic(material) {
  const statuses = topicStatuses(material);
  const notStarted = statuses.find((t) => t.status === 'NOT STARTED');
  if (notStarted) return notStarted;
  const learning = statuses.filter((t) => t.status === 'LEARNING' || t.status === 'DEVELOPING');
  if (learning.length) return learning.sort((a, b) => a.mastery - b.mastery)[0];
  return statuses.sort((a, b) => a.mastery - b.mastery)[0] || null;
}
