'use strict';
const { createHash } = require('node:crypto');

const { fileInstructions: instructions, filePromptFor: promptFor } = require('./generation-prompts.cjs');
const textSchema = { type: 'string', minLength: 1, pattern: '\\S' };
const resultSchema = {
  type: 'object', additionalProperties: false, required: ['facts'], properties: {
    facts: { type: 'array', items: {
      type: 'object', additionalProperties: false, required: ['name', 'statement', 'cards'], properties: {
        name: textSchema, statement: textSchema,
        cards: { type: 'array', minItems: 1, items: {
          type: 'object', additionalProperties: false, required: ['question', 'answer'],
          properties: { question: textSchema, answer: textSchema },
        } },
      },
    } },
  },
};
const fail = message => { throw new Error(message); };
function nonblank(value, label) {
  if (typeof value !== 'string' || !value.trim()) fail(`필수 항목이 비어 있어요: ${label}`);
}
function object(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${label} 형식이 올바르지 않아요.`);
  if (Object.keys(value).some(key => !keys.includes(key))) fail(`${label}에 지원하지 않는 항목이 있어요.`);
  if (keys.some(key => !Object.hasOwn(value, key))) fail(`${label}에 필요한 항목이 빠졌어요.`);
}
function validateResult(result) {
  object(result, ['facts'], '결과');
  if (!Array.isArray(result.facts)) fail('사실 배열을 반환해야 해요.');
  const statements = new Set(), questions = new Set();
  for (const fact of result.facts) {
    object(fact, ['name', 'statement', 'cards'], '사실');
    nonblank(fact.name, '사실 이름'); nonblank(fact.statement, '사실 설명');
    const statement = fact.statement.trim();
    if (statements.has(statement)) fail('같은 사실 설명이 중복됐어요. 서로 다른 사실만 한 번씩 반환해 주세요.');
    statements.add(statement);
    if (!Array.isArray(fact.cards) || !fact.cards.length) fail('사실마다 카드가 하나 이상 필요해요.');
    for (const card of fact.cards) {
      object(card, ['question', 'answer'], '카드');
      nonblank(card.question, '질문'); nonblank(card.answer, '답');
      const question = card.question.trim();
      if (questions.has(question)) fail('같은 질문이 중복됐어요. 서로 다른 질문을 제안해 주세요.');
      questions.add(question);
    }
  }
}
const high = code => code >= 0xd800 && code <= 0xdbff;
const low = code => code >= 0xdc00 && code <= 0xdfff;
function validUnicode(text) {
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    if (high(code)) { if (!low(text.charCodeAt(++index))) return false; }
    else if (low(code)) return false;
  }
  return true;
}
function validateFileInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('파일 입력 형식이 올바르지 않아요.');
  const { name, markdown } = input;
  nonblank(name, '파일 이름');
  if (/\p{Cc}/u.test(name)) fail('파일 이름에 제어 문자를 넣을 수 없어요.');
  if (typeof markdown !== 'string' || !markdown.trim()) fail('원본 Markdown이 비어 있어요.');
  if (!validUnicode(markdown)) fail('원본 Markdown에 올바르지 않은 유니코드 문자가 있어요.');
  if (Buffer.byteLength(markdown, 'utf8') > 2 * 1024 * 1024) fail('원본 Markdown이 2 MiB UTF-8 한도를 넘었어요.');
  const fingerprint = createHash('sha256').update(JSON.stringify([name, markdown]), 'utf8').digest('hex');
  return { name, markdown, fingerprint };
}
const estimate = prompt => Math.ceil(Buffer.byteLength(instructions + JSON.stringify(resultSchema) + prompt, 'utf8') / 3) + 256;
function prepareFileChunks(options) {
  const { name, markdown } = validateFileInput(options);
  const { chunkBudget, ranges } = options;
  if (!Number.isSafeInteger(chunkBudget) || chunkBudget < 1) fail('입력 예산은 양의 정수여야 해요.');
  const boundary = offset => !(offset > 0 && offset < markdown.length && high(markdown.charCodeAt(offset - 1)) && low(markdown.charCodeAt(offset)));
  if (ranges !== undefined && !Array.isArray(ranges)) fail('원본 범위는 배열이어야 해요.');
  const spans = ranges === undefined ? [{ start: 0, end: markdown.length }] : ranges.map(range => {
    if (!range || !Number.isSafeInteger(range.start) || !Number.isSafeInteger(range.end) || range.start < 0 || range.end <= range.start || range.end > markdown.length || !boundary(range.start) || !boundary(range.end)) fail('원본 범위마다 유니코드 코드 포인트 경계에 맞는 올바른 UTF-16 오프셋이 필요해요.');
    return { start: range.start, end: range.end };
  });
  const ordered = [...spans].sort((a, b) => a.start - b.start);
  if (ordered.some((span, index) => index && span.start < ordered[index - 1].end)) fail('원본 범위는 겹칠 수 없어요.');
  const plan = (start, end) => {
    const input = { name, markdown: markdown.slice(start, end) }, prompt = promptFor(input);
    return { start, end, input, prompt, tokens: estimate(prompt) };
  };
  // Match core extraction's source-only chars/4 budget. Filename, JSON
  // escaping, instructions and schema remain in the full-request estimate.
  const characterAllowance = chunkBudget * 4;
  const chunks = [];
  for (const span of spans) {
    let start = span.start;
    while (start < span.end) {
      let end = Math.min(span.end, start + characterAllowance);
      if (!boundary(end)) end--;
      if (end < span.end) {
        const prefix = markdown.slice(start, end);
        let paragraphEnd = -1;
        for (const match of prefix.matchAll(/\r?\n[ \t]*\r?\n/g)) paragraphEnd = match.index + match[0].length;
        const newlineEnd = Math.max(prefix.lastIndexOf('\n'), prefix.lastIndexOf('\r')) + 1;
        const preferred = paragraphEnd > 0 ? paragraphEnd : newlineEnd;
        if (preferred > 0) end = start + preferred;
      }
      chunks.push(plan(start, end)); start = end;
    }
  }
  return chunks;
}

module.exports = { instructions, resultSchema, validateResult, validateFileInput, prepareFileChunks };
