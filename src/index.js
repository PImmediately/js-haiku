import { Suzume } from "@libraz/suzume";
import Kuroshiro from "kuroshiro";
import KuromojiAnalyzer from "kuroshiro-analyzer-kuromoji";

const reWord = /^[ァ-ヾ]+$/;
const reIgnoreText = /[[\]「」『』、。？！]/g;
const reIgnoreChar = /[ァィゥェォャュョ]/g;
const reKana = /^[ァ-タダ-ヶ]+$/;
const reKanaOnly = /^[ぁ-ゖァ-ヶー]+$/;

const wordPoS = new Set([
	"NOUN",
	"PRON",
	"ADJ",
	"ADV",
	"DET",
	"CONJ",
	"INTJ",
	"VERB",
	"OTHER",
]);

let instance;
let reader;

const readingCache = new Map();

function getInstance() {
	return (instance ??= Suzume.create());
}

function getReader() {
	return (reader ??= (async () => {
		const Ctor = Kuroshiro.default ?? Kuroshiro;
		const Analyzer = KuromojiAnalyzer.default ?? KuromojiAnalyzer;
		const k = new Ctor();
		await k.init(new Analyzer());
		return k;
	})());
}

function toKatakana(s) {
	return s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
}

async function readSurface(surface) {
	if (reKana.test(surface)) return surface;
	if (reKanaOnly.test(surface)) return toKatakana(surface);

	const cached = readingCache.get(surface);
	if (cached !== undefined) return cached;

	const k = await getReader();
	const yomi = await k.convert(surface, { to: "katakana" });
	readingCache.set(surface, yomi);
	return yomi;
}

async function toToken(m) {
	return {
		surface: m.surface,
		pos: m.pos,
		extendedPos: m.extendedPos,
		yomi: await readSurface(m.surface),
	};
}

async function tokenize(text) {
	const suzume = await getInstance();
	const tokens = await Promise.all(suzume.analyze(text).map(toToken));
	return tokens.filter((t) => !isIgnore(t));
}

function countChars(s) {
	return [...s.replace(reIgnoreChar, "")].length;
}

function isIgnore(token) {
	return token.pos === "SYMBOL" || token.surface.trim() === "";
}

function isWord(token) {
	if (wordPoS.has(token.pos)) return true;
	return token.extendedPos === "PART_列挙";
}

function isEnd(token) {
	return !(token.pos === "PREFIX" && token.surface.includes("御"));
}

const defaultMatchOptions = {
	rule: [5, 7, 5],
};

export async function match(text, options = {}) {
	const _options = { ...defaultMatchOptions, ...options };
	if (_options.rule.length === 0) return false;

	text = text.replace(reIgnoreText, " ");
	const tokens = await tokenize(text);

	let pos = 0;
	const r = [..._options.rule];

	for (let i = 0; i < tokens.length; i++) {
		const tok = tokens[i];
		const y = tok.yomi;

		if (!reWord.test(y)) {
			if (y === "、") continue;
			return false;
		}

		if (
			(pos >= r.length) ||
			(
				(r[pos] === _options.rule[pos]) &&
				(!isWord(tok))
			)
		) return false;

		const n = countChars(y);
		r[pos] -= n;

		if (r[pos] === 0) {
			if (!isEnd(tok)) return false;

			pos++;
			if (
				(pos === r.length) &&
				(i === tokens.length - 1)
			) return true;
		}
	}

	return false;
}

const defaultFindOptions = {
	rule: [5, 7, 5],
};

export async function find(text, options = {}) {
	const _options = { ...defaultFindOptions, ...options };
	if (_options.rule.length === 0) return [];

	text = text.replace(reIgnoreText, " ");

	const tokens = await tokenize(text);

	for (let i = 0; i < tokens.length; i++) {
		if (reKana.test(tokens[i].surface)) {
			let surface = tokens[i].surface;
			let j = i + 1;
			for (; j < tokens.length; j++) {
				if (reKana.test(tokens[j].surface)) {
					surface += tokens[j].surface;
				} else break;
			}
			tokens[i].surface = surface;
			tokens[i].yomi = surface;

			const removeCount = j - i - 1;
			if (removeCount > 0) tokens.splice(i + 1, removeCount);
		}
	}

	const ret = [];

	let pos = 0;
	let r = [..._options.rule];
	let sentence = "";
	let start = 0;
	let ambigous = 0;

	for (let i = 0; i < tokens.length; i++) {
		const tok = tokens[i];

		if (!tok.surface) continue;

		const y = tok.yomi;

		if (!reWord.test(y)) {
			if (y === "、") continue;
			pos = 0;
			ambigous = 0;
			sentence = "";
			r = [..._options.rule];
			continue;
		}

		if (
			(pos >= _options.rule.length) ||
			(
				(r[pos] === _options.rule[pos]) &&
				(!isWord(tok))
			)
		) {
			pos = 0;
			ambigous = 0;
			sentence = "";
			r = [..._options.rule];
			continue;
		}

		ambigous += (y.match(/ッ/g)?.length || 0) + (y.match(/ー/g)?.length || 0);

		const n = countChars(y);
		r[pos] -= n;

		sentence += tok.surface;

		if (
			(r[pos] >= 0) && (
				(r[pos] === 0) ||
				(r[pos] + ambigous === 0)
			)
		) {
			pos++;

			if (pos === r.length) {
				if (isEnd(tok)) {
					ret.push(sentence);
					start = i + 1;
				}

				pos = 0;
				ambigous = 0;
				sentence = "";
				r = [..._options.rule];
				continue;
			}

			sentence += " ";
		} else if (r[pos] < 0) {
			i = start + 1;
			start++;

			pos = 0;
			ambigous = 0;
			sentence = "";
			r = [..._options.rule];
		}
	}

	return ret;
}

export async function init() {
	await Promise.all([getInstance(), getReader()]);
}

export async function destroy() {
	const current = instance;
	instance = undefined;
	(await current)?.destroy();
	reader = undefined;
	readingCache.clear();
}