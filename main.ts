import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Entry = {
  sentence: string;
  job: string;
  insiderDetail: string;
  guardCriteria: Record<string, readonly number[]>;
};

const entry: Entry = {
  sentence: "By 2027, an accountant's job will be signing off on the plug AI posted to make the ledger balance.",
  job: 'accountant',
  insiderDetail: 'plug',
  guardCriteria: {
    singleLine: [3, 4],
    nonblank: [1, 3],
    printable: [3, 4],
    characterLimit: [4],
    terminalPunctuation: [3, 4],
    noSentenceBreak: [3, 4],
    namedJob: [1],
    jobIdentity: [1],
    insiderDetail: [2, 5],
    tradeArtifact: [2],
    year2027: [1],
    noHedges: [3, 4],
    noGenericDoom: [1, 2, 4],
    byteEquality: [3, 4],
  },
};

/*
 * Assertion-to-criterion map (editorial quality still needs human judgment):
 * singleLine -> 3, 4: preserve a single beat without extra lines.
 * nonblank -> 1, 3: require an actual, readable entry.
 * printable -> 3, 4: exclude hidden characters and broken presentation.
 * characterLimit -> 4: enforce the tight-language gate.
 * terminalPunctuation -> 3, 4: finish exactly one sentence.
 * noSentenceBreak -> 3, 4: prevent a second setup or explanation.
 * namedJob -> 1: explicitly name a qualifying kind of work.
 * jobIdentity -> 1: keep the sentence tied to its recorded occupation.
 * insiderDetail -> 2, 5: retain the selected trade detail and its premise.
 * tradeArtifact -> 2: independently require a concrete work artifact.
 * year2027 -> 1: anchor the prediction to the requested year.
 * noHedges -> 3, 4: keep the claim direct and remove verbal padding.
 * noGenericDoom -> 1, 2, 4: reject generic takeover filler.
 * byteEquality -> 3, 4: ship the exact validated beat with no added newline.
 */
function guard(name: string, condition: boolean): void {
  assert(condition, `Guard failed: ${name}`);
}

const text = entry.sentence;
const characterCount = [...text].length;
guard('singleLine', !/[\r\n]/u.test(text));
guard('nonblank', text.trim().length > 0);
guard('printable', !/[\p{C}\p{Zl}\p{Zp}]/u.test(text));
guard('characterLimit', characterCount >= 1 && characterCount <= 140);
guard('terminalPunctuation', /[.!?]$/u.test(text) && (text.match(/[.!?]/gu) ?? []).length === 1);
guard('noSentenceBreak', !/[.!?] /u.test(text));
guard('namedJob', /(accountant|radiologist|nurse|engineer|reporter|adjuster|translator|controller|pharmacist|inspector|lawyer|teacher|surveyor|actuary)/i.test(text));
guard('jobIdentity', text.includes(entry.job));
guard('insiderDetail', text.includes(entry.insiderDetail));
// Criterion 2 rewards a detail only a practitioner would think of;
// fail the build when the line drifts back into generic takeover jokes.
guard('tradeArtifact', /(invoice|reconcile|ledger|chart|charting|scan|sign-off|stamp|docket|transcript|claim|dosage|clearance|drawing|permit|close)/i.test(text));
guard('year2027', /2027/.test(text));
guard('noHedges', !/\b(could|might|maybe|possibly|perhaps|probably)\b/i.test(text));
guard('noGenericDoom', !/\b(future of work|take our jobs|take over|rise of the machines|the machines)\b/i.test(text));

const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const outputPath = join(outputDirectory, 'entry.txt');
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(outputPath, text, 'utf8');
const expectedBytes = Buffer.from(text, 'utf8');
const actualBytes = readFileSync(outputPath);
guard('byteEquality', actualBytes.equals(expectedBytes));
console.log(`Characters: ${characterCount}`);
console.log(`Bytes: ${actualBytes.length}`);
console.log(text);
