#!/usr/bin/env node
// The only way the planner skills change a plan state file (ADR 0002). Each command reads plan.json,
// makes one change, raises the revision and writes the file whole (a temporary file, then rename),
// but only when the result passes Switchboard's schema and plan rules, copied in ../contracts/.
// A refused change leaves the file as it was and says why. The rules it keeps (ADR 0002):
// - every file is read through readBounded: never through a link, never past its size limit;
// - plan.json is replaced only if it still holds exactly the text the command read, and a new file
//   never replaces one already there;
// - a reply acts only under the one name Switchboard gives it, so it acts at most once.
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, chmodSync, existsSync, lstatSync, realpathSync, rmSync, linkSync, unlinkSync, openSync, fstatSync, readSync, closeSync, constants } from 'node:fs';
import { approvedBriefs, inspectBoard } from './board.mjs';
import { backlog } from './backlog.mjs';
import { setupName, setupReadiness, verifySetup } from './setup.mjs';
import { decisions, githubRead, verifyPr } from './decisions.mjs';
import { homedir } from 'node:os';
import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from '../contracts/json-schema-lite.mjs';
import { boardProblems, LIMITS, STACK_LAYERS, planProblems, replyFileName, replyProblems, stackReviewProblems, workflowFileName } from '../contracts/plan-contracts.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const boardSchema = readJson(path.join(here, '../contracts/board-copy.schema.json'));
const planSchema = readJson(path.join(here, '../contracts/plan-state.schema.json'));
const replySchema = readJson(path.join(here, '../contracts/plan-reply.schema.json'));
const stackReviewSchema = readJson(path.join(here, '../contracts/stack-review.schema.json'));
const workflowSchema = readJson(path.join(here, '../workflow.schema.json'));

const USAGE = `usage: plan-state <command> --plan <folder> [options]
  start --idea <text> --repo-path <path|-> --repo-name <owner/name|-> (--new|--existing)
        --agent claudeCode|codex --terminal <name|->   (follows this skill's own workflow.json)
        or: start --from <plan>/start.json             (as Switchboard writes it: the same values, from a file)
  step <S#> working|done|notApplicable [--note <text>] [--reason <text> --by simon|planner]
  ask <Q-NN|F-NN> [--text <text>] [--proposed <text>] [--option <text>]... [--not-blocking]
  wait answers --step S3|S4 | wait followUpsDone | wait approval A1 --step S5   (S5: the Plan tab then offers the review)
  answer <Q-NN|F-NN> [--status answered|later|notApplicable] [--text <text>]   (typed in the terminal)
  followups-done                                                               (typed in the terminal)
  more-follow-ups --text <his question>                                        (typed in the terminal)
  prd --file <path>                        (S6: record the PRD and wait for A2)
  decisions --file <path> [--pr <url> --branch <docs/branch>] (S7: wait for A3)
  setup-confirm                            (S8: confirm owner/name and visibility in the Plan tab)
  setup-ready [--before-create]            (S8: verify prerequisites before creation or first push)
  setup --pr <url>                         (S8: record the protected setup PR for A4)
  backlog --file <path> [--replace-incompatible] (S9: record the draft and wait for A5)
  board --project <number> [--preview]     (S10: preview pending actions or verify and finish)
  check-merge                              (verify Simon's merge for A3 or A4)
  review --file <path>                     (S5: check the stack review, save it as stack-review.json, record it)
  replies                                                                      (act on the Plan tab's replies)`;

const WORKFLOW_LIMIT = 256 * 1024; // a workflow version file (docs/contracts/plan-state.md in Switchboard)
const LOCK_LIMIT = 20; // a process number
const START_LIMIT = 64 * 1024; // a start file: an idea of at most 4,000 characters and a repository
const START_FIELDS = ['schemaVersion', 'idea', 'repository', 'agent', 'terminal'];
const START_OPTIONS = ['idea', 'repo-path', 'repo-name', 'new', 'existing', 'agent', 'terminal'];
const VALUED = new Set(['plan', 'project', 'from', 'idea', 'repo-path', 'repo-name', 'agent', 'terminal', 'note', 'reason', 'by', 'text', 'proposed', 'option', 'status', 'step', 'file', 'branch', 'pr']);
const FLAGS = new Set(['new', 'existing', 'not-blocking', 'before-create', 'preview', 'replace-incompatible']);
const HISTORY = { answer: 'answered', later: 'later', notApplicable: 'notApplicable', followUpsDone: 'followUpsDone', moreFollowUps: 'moreFollowUps', approve: 'approved', requestChanges: 'changesRequested', comment: 'commented' };
// Approvals are given only in the Plan tab (Simon, 2026-12-17): no command here approves or requests changes (PS7).
// What a step's exit records in its history note (workflow S1 exit, S2 output).
const EXIT_NOTE = { S1: 'the idea restated in one paragraph', S2: 'its scan notes' };
// Every plan has an intake and asks its questions, and S4 ends only when Simon says so.
const NEVER_SKIPPED = new Set(['S1', 'S3', 'S4']);
const REVIEW = { id: 'stack-review', file: 'stack-review.json', step: 'S5' }; // docs/rules/PS-plan-stack.md
const HISTORY_TEXT_LIMIT = 4000;
const PENDING = `.${REVIEW.file}.pending`; // A review being recorded: { revision, kept } (PS2)

class Refusal extends Error {
  constructor(problems, code = 1) { super(problems.join('\n')); this.code = code; }
}
const refuse = (...problems) => { throw new Refusal(problems); };
const usage = (problem) => { throw new Refusal([problem, USAGE], 2); };
const dash = (value) => (value === '-' ? null : value);

function parse(argv) {
  const positional = [];
  const options = { option: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) { positional.push(arg); continue; }
    const name = arg.slice(2);
    if (FLAGS.has(name)) { options[name] = true; continue; }
    if (!VALUED.has(name) || i + 1 >= argv.length) usage(`unknown or incomplete option ${arg}`);
    if (name === 'option') options.option.push(argv[++i]);
    else options[name] = argv[++i];
  }
  return { positional, options };
}

/** Every folder and file the script uses must be what it should be, and never a link, so no read or
 * write goes through one. A missing entry passes; the caller decides whether it may be missing. */
function expect(entry, kind) {
  const stat = lstatSync(entry, { throwIfNoEntry: false });
  if (!stat) return false;
  if (stat.isSymbolicLink()) refuse(`${entry} is a link`);
  if (kind === 'folder' ? !stat.isDirectory() : !stat.isFile()) refuse(`${entry} is not a ${kind}`);
  return true;
}

const alive = (pid) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
};

/** One command at a time per plan: an exclusive lock file for the whole command. The lock appears
 * already holding its process number (written to a temporary file, then hard-linked into place, which
 * fails if a lock exists). A lock whose process has died is taken over; one that does not hold a
 * process number is refused, never taken over. Returns the function that releases it. */
function lock(planDir) {
  const file = path.join(planDir, '.plan.lock');
  const existing = lstatSync(file, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) refuse(`${file} is not a lock file: remove it if no plan-state command is running`);
  const mine = String(process.pid);
  const temporary = path.join(planDir, `.plan.lock.${randomBytes(6).toString('hex')}.tmp`);
  writePrivate(temporary, mine, 'wx');
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        linkSync(temporary, file);
        return () => { if (holderOf(file) === mine) rmSync(file, { force: true }); };
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        const holder = holderOf(file);
        if (holder === null) continue;
        if (!/^[1-9][0-9]{0,9}$/.test(holder)) refuse(`${file} does not hold a process number: remove it if no plan-state command is running`);
        if (alive(Number(holder)) || !takeOver(file, holder)) break;
      }
    }
    return refuse('another plan-state command is running on this plan: run the command again');
  } finally {
    rmSync(temporary, { force: true });
  }
}

/** The process number in a lock file, or null once it is gone. */
function holderOf(file) {
  if (!existsSync(file)) return null;
  return readBounded(file, LOCK_LIMIT, 'does not hold a process number: remove it if no plan-state command is running');
}

/** Moves a dead process's lock out of the way, atomically: if another command took it over first, the
 * file moved is its live lock, which is put back, and the takeover fails. */
function takeOver(file, deadHolder) {
  const stale = `${file}.${randomBytes(6).toString('hex')}.stale`;
  try { renameSync(file, stale); } catch (error) { if (error.code === 'ENOENT') return true; throw error; }
  try {
    if (readBounded(stale, LOCK_LIMIT) === deadHolder) return true;
    try { linkSync(stale, file); } catch (error) { if (error.code !== 'EEXIST') throw error; }
    return false;
  } finally { rmSync(stale, { force: true }); }
}

/** The plan folder must be in the plans folder of Switchboard's state folder, compared by real path. */
function anchored(planDir, stateDir) {
  const real = (entry) => (existsSync(entry) ? realpathSync(entry) : path.resolve(entry));
  const id = path.basename(planDir);
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) usage(`the plan id ${id} must match ^[a-z0-9][a-z0-9-]{0,63}$`);
  const plans = path.dirname(planDir);
  const plansEntry = lstatSync(plans, { throwIfNoEntry: false });
  if (path.basename(plans) !== 'plans' || (plansEntry && !plansEntry.isDirectory()) || real(path.dirname(plans)) !== real(stateDir)) usage('--plan must be a folder inside <state>/plans, where <state> is Switchboard__StateDirectory or ~/.switchboard');
}

function writePrivate(file, text, flag = 'w') {
  writeFileSync(file, text, { mode: 0o600, flag });
  chmodSync(file, 0o600);
}

/** The text of a file, read only if it is a file (not a link) within its size limit. The file is opened
 * once without following a link, and no more than limit + 1 bytes are read from it, so a file that
 * grows or is swapped after the check is still refused. */
function readBounded(file, limit, tooLarge = `is over ${limit} bytes`, check = () => {}) {
  if (!expect(file, 'file')) refuse(`${file} is missing`);
  let fd;
  try { fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK); } catch (error) {
    if (error.code === 'ELOOP') refuse(`${file} is a link`);
    if (error.code === 'ENOENT') refuse(`${file} is missing`);
    throw error;
  }
  try {
    const opened = fstatSync(fd);
    if (!opened.isFile()) refuse(`${file} is not a file`);
    check(opened); // On the file actually read, never on an earlier look at its path.
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    for (let read; length <= limit && (read = readSync(fd, buffer, length, limit + 1 - length, null)) > 0;) length += read;
    if (length > limit) refuse(`${file} ${tooLarge}`);
    return buffer.toString('utf8', 0, length);
  } finally { closeSync(fd); }
}

/** JSON text the planner's file tools could also have written: valid JSON matching its schema, or refused. */
function parseChecked(file, text, schema, name) {
  let value;
  try { value = JSON.parse(text); } catch (error) { refuse(`${file} could not be read as JSON: ${error.message}`); }
  const problems = validate(schema, value);
  if (problems.length) refuse(`${file} does not match ${name}:`, ...problems);
  return value;
}

const readChecked = (file, limit, schema, name) => parseChecked(file, readBounded(file, limit), schema, name);

/** Reads the plan, the text it was read from (so a save can tell it changed), and its workflow copy. */
function load(planDir) {
  const file = path.join(planDir, 'plan.json');
  if (!existsSync(file)) refuse(`${planDir} has no plan.json: start the plan first`);
  const seen = readBounded(file, LIMITS.planFile);
  const plan = parseChecked(file, seen, planSchema, 'its schema');
  if (plan.id !== path.basename(planDir)) refuse(`${file} names plan ${plan.id}, not ${path.basename(planDir)}`);
  recoverReview(planDir, plan);
  const workflowFile = path.join(path.dirname(planDir), workflowFileName(plan.workflow));
  expect(path.dirname(workflowFile), 'folder');
  return { plan, seen, workflow: readChecked(workflowFile, WORKFLOW_LIMIT, workflowSchema, 'the workflow schema') };
}

/** Finishes a review recording a crash interrupted (PS2): if the plan was saved after it, only the leftovers go; if not,
 * the review file goes back to the one the plan names (or none). Runs under the plan's lock, before anything else. */
function recoverReview(planDir, plan) {
  const pending = path.join(planDir, PENDING);
  if (!expect(pending, 'file')) return;
  let marker;
  try { marker = JSON.parse(readBounded(pending, 1024)); } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    rmSync(pending, { force: true }); // Never whole: it is written before any review file changes, so nothing to undo.
    return;
  }
  const keptName = /^\.stack-review\.json\.[0-9a-f]{12}\.kept$/;
  if (!Number.isInteger(marker?.revision) || !(marker.kept === null || (typeof marker.kept === 'string' && keptName.test(marker.kept)))) {
    refuse(`${pending} could not be read: compare stack-review.json with plan.json, then remove it`);
  }
  const kept = marker.kept === null ? null : path.join(planDir, marker.kept);
  const final = path.join(planDir, REVIEW.file);
  if (plan.revision <= marker.revision) {
    if (kept && expect(kept, 'file')) renameSync(kept, final);
    else if (marker.kept === null) rmSync(final, { force: true });
  } else if (kept) rmSync(kept, { force: true });
  rmSync(pending, { force: true });
}

/** Writes the plan with a raised revision, if plan.json still holds the text it was read from
 * (seen is null for a new plan, which must not exist yet). */
function save(planDir, plan, workflow, now, seen) {
  const file = path.join(planDir, 'plan.json');
  const current = existsSync(file) ? readBounded(file, LIMITS.planFile) : null;
  if (current !== seen) refuse('plan.json changed since it was read: run the command again');
  plan.revision += 1;
  plan.updatedAt = now.toISOString();
  const problems = [...validate(planSchema, plan), ...planProblems(plan, workflow, readdirSync(planDir))];
  if (problems.length) refuse(...problems);
  const text = `${JSON.stringify(plan, null, 2)}\n`;
  if (Buffer.byteLength(text) > LIMITS.planFile) refuse(`plan.json would be over ${LIMITS.planFile} bytes`);
  expect(planDir, 'folder');
  const temporary = path.join(planDir, `.plan.json.${randomBytes(6).toString('hex')}.tmp`);
  writePrivate(temporary, text, 'wx');
  if (seen !== null) renameSync(temporary, file);
  else {
    try { linkSync(temporary, file); } catch (error) { if (error.code === 'EEXIST') refuse(`${planDir} already has a plan`); throw error; } finally { rmSync(temporary, { force: true }); }
  }
  return `revision ${plan.revision}`;
}

/** The follow-up questions can end only when none is unanswered (IDEA-05). */
function followUpsSettled(plan, then) {
  const open = plan.questions.find((q) => q.step === 'S4' && q.status === 'open');
  if (open) refuse(`${open.id} is not answered: ${then}`);
}

/** A date-time as a moment, so times written with different offsets or fractions compare correctly. */
const moment = (dateTime) => Date.parse(dateTime);

const stillWaiting = (plan) => `${plan.waitingFor.step} waits for Simon's ${plan.waitingFor.kind}: nothing in it changes until his reply`;

function endWait(plan) {
  plan.steps.find((s) => s.id === plan.waitingFor.step).status = 'working';
  plan.waitingFor = null;
}

/** Applies one of Simon's replies, from the Plan tab or typed in the terminal, the same way. */
function apply(plan, reply) {
  plan.history.push({ at: reply.at, kind: HISTORY[reply.kind], target: reply.target, text: historyText(reply), by: 'simon', source: reply.source });
  const question = plan.questions.find((q) => q.id === reply.target);
  if (question) {
    Object.assign(question, { status: reply.kind === 'answer' ? 'answered' : reply.kind, answer: reply.text ?? '', answeredAt: reply.at, source: reply.source });
    // Simon leaving a follow-up question for later decides it does not block: it becomes a type:decision issue (IDEA-05).
    if (reply.kind === 'later' && question.step === 'S4') question.blocking = false;
    const waiting = plan.waitingFor;
    if (waiting?.kind === 'answers' && !plan.questions.some((q) => q.step === waiting.step && q.status === 'open')) endWait(plan);
  } else if (reply.kind === 'approve') {
    const step = plan.steps.find((s) => s.id === plan.waitingFor.step);
    step.status = 'done';
    plan.history.push({ at: reply.at, kind: 'stepDone', target: step.id, text: null, by: 'simon', source: 'tab' });
    plan.waitingFor = null;
  } else if (reply.kind !== 'comment') endWait(plan); // A comment alone never ends the wait (PS3, PS5).
}

/** What the history records of a reply: a comment on one row names the row, within the history's text limit (PS5). */
function historyText(reply) {
  if (reply.kind !== 'comment' || !reply.part) return reply.text;
  // Counted in characters (code points), as the schemas count maxLength, and never cut inside one.
  const characters = [...`On ${reply.part.id}: ${reply.text}`];
  return characters.length > HISTORY_TEXT_LIMIT ? `${characters.slice(0, HISTORY_TEXT_LIMIT - 1).join('')}…` : characters.join('');
}

/** The start options from the start file Switchboard writes in the plan folder (Switchboard #170): the idea
 * reaches the plan from a file private to Simon, never through a command line or a terminal. Only this plan's
 * own start.json is read, only as a plain file no one else can read, and only with exactly its fields. */
function startOptions(planDir, from) {
  const file = path.join(planDir, 'start.json');
  if (path.resolve(from) !== path.resolve(file)) refuse(`--from must name this plan's own start.json, ${file}`);
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) refuse(`${planDir} has no start file`);
  if (!stat.isFile()) refuse(`${file} is not a plain file`);
  let body;
  try { body = JSON.parse(readBounded(file, START_LIMIT, undefined, opened => {
    if (opened.mode & 0o077) refuse(`${file} is readable by others: it must be private to its owner (mode 600)`);
  })); } catch (error) {
    if (error instanceof Refusal) throw error;
    refuse(`${file} is not valid JSON`);
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) refuse(`${file} must hold one object`);
  for (const key of Object.keys(body)) if (!START_FIELDS.includes(key)) refuse(`${file} has an unknown field ${key}`);
  for (const key of START_FIELDS) if (!(key in body)) refuse(`${file} needs ${key}`);
  const { schemaVersion, idea, repository: r, agent, terminal } = body;
  if (schemaVersion !== 1) refuse(`${file} must be schemaVersion 1`);
  if (typeof idea !== 'string') refuse(`${file}: idea must be text`);
  if (r === null || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).sort().join() !== 'isNew,name,path'
    || typeof r.isNew !== 'boolean' || ![r.path, r.name].every((v) => v === null || typeof v === 'string')) {
    refuse(`${file}: repository must be { path, name, isNew }`);
  }
  if (typeof agent !== 'string') refuse(`${file}: agent must be text`);
  if (terminal !== null && typeof terminal !== 'string') refuse(`${file}: terminal must be text or null`);
  // The values are checked as the plan's, by its schema and rules, when start builds the plan from them.
  return { idea, 'repo-path': r.path ?? '-', 'repo-name': r.name ?? '-', new: r.isNew, existing: !r.isNew, agent, terminal: terminal ?? '-' };
}

function start(planDir, given, now) {
  if (existsSync(path.join(planDir, 'plan.json'))) refuse(`${planDir} already has a plan`);
  if ('from' in given && START_OPTIONS.some((name) => name in given)) usage('start takes --from or the flags, not both');
  const o = 'from' in given ? startOptions(planDir, given.from) : given;
  if (!o.idea || !o.agent || !('repo-path' in o) || !('repo-name' in o) || !('terminal' in o) || o.new === o.existing) usage('start needs --idea, --repo-path, --repo-name, --new or --existing, --agent and --terminal');
  if (o.existing && dash(o['repo-path']) === null) refuse('an existing repository needs --repo-path, its local checkout, for the scan in S2 (IDEA-02)');
  const source = path.join(here, '../workflow.json');
  const text = readBounded(source, WORKFLOW_LIMIT);
  const workflow = parseChecked(source, text, workflowSchema, 'the workflow schema');
  const workflows = path.join(path.dirname(planDir), '_workflows');
  const copy = path.join(path.dirname(planDir), workflowFileName(workflow));
  expect(workflows, 'folder');
  expect(copy, 'file');
  const plan = {
    schemaVersion: 1,
    workflow: { name: workflow.name, version: workflow.version },
    id: path.basename(planDir),
    revision: 0,
    updatedAt: now.toISOString(),
    idea: o.idea,
    repository: { path: dash(o['repo-path']), name: dash(o['repo-name']), isNew: Boolean(o.new) },
    planner: { agent: o.agent, terminal: dash(o.terminal) },
    steps: workflow.steps.map((s, i) => ({ id: s.id, status: i === 0 ? 'working' : 'notStarted', notApplicableReason: null, decidedBy: null })),
    waitingFor: null,
    questions: [],
    outputs: [],
    history: [],
  };
  const problems = [...validate(planSchema, { ...plan, revision: 1 }), ...planProblems(plan, workflow, [])];
  if (problems.length) refuse(...problems);
  if (existsSync(copy) && readBounded(copy, WORKFLOW_LIMIT) !== text) refuse(`${copy} differs from ${source}: a changed workflow needs a new version`);
  mkdirSync(workflows, { recursive: true, mode: 0o700 });
  if (!existsSync(copy)) {
    try { writePrivate(copy, text, 'wx'); } catch (error) { if (error.code !== 'EEXIST') throw error; }
    if (readBounded(copy, WORKFLOW_LIMIT) !== text) refuse(`${copy} differs from ${source}: a changed workflow needs a new version`);
  }
  mkdirSync(planDir, { recursive: true, mode: 0o700 });
  expect(planDir, 'folder');
  chmodSync(planDir, 0o700);
  const release = lock(planDir);
  try {
    return `plan ${plan.id} started; ${save(planDir, plan, workflow, now, null)}`;
  } finally { release(); }
}

function step(plan, workflow, [id, status], o, now) {
  if (!id) usage('step needs a step id, S1 to S12');
  if (!['working', 'done', 'notApplicable'].includes(status)) usage('status must be one of working, done, notApplicable');
  const index = plan.steps.findIndex((s) => s.id === id);
  if (index < 0) refuse(`there is no step ${id}`);
  const s = plan.steps[index];
  const previous = plan.steps[index - 1];
  if (status === 'notApplicable' && (!o.reason || !['simon', 'planner'].includes(o.by))) refuse(`${id} as not applicable needs --reason and --by simon|planner (WF-03)`);
  if (plan.waitingFor?.step === id) refuse(`${id} waits for Simon's ${plan.waitingFor.kind}: only his reply ends the wait`);
  if (status === 'notApplicable' && NEVER_SKIPPED.has(id)) refuse(`${id} cannot be marked not applicable: every plan goes through it`);
  if (status === 'notApplicable' && id !== 'S2' && o.by !== 'simon') refuse(`only Simon decides that ${id} is not applicable: --by simon, with his reason (WF-03)`);
  if (s.status === 'done' || s.status === 'notApplicable') refuse(`${id} is ${s.status === 'done' ? 'done' : 'not applicable'}: reopening a step comes with the A7 changes (PL3)`);
  if (id === 'S2' && plan.repository.isNew && status !== 'notApplicable') refuse('S2 is not applicable to a new repository: mark it notApplicable --reason "new repository" --by planner');
  if (id === 'S2' && !plan.repository.isNew && status === 'notApplicable') refuse('S2 scans an existing repository: it is not applicable only to a new one (IDEA-02)');
  if (status === 'done' && s.status !== 'working') refuse(`${id} has not started`);
  const closing = workflow.steps.find((x) => x.id === id)?.approval;
  if (id==='S10' && status!=='working') refuse('Only a verified board completes S10');
  if (id==='S8' && status!=='working') refuse('Only Simon’s verified setup PR merge closes A4');
  if (status === 'done' && closing) refuse(`${id} is done only once Simon approves ${closing} in the Plan tab`);
  if (previous && !['done', 'notApplicable'].includes(previous.status)) refuse(`${previous.id} is not finished`);
  if (closing && status === 'notApplicable') refuse(`${id} cannot be skipped: only the Plan tab decides ${closing}`);
  if (id === 'S4' && status === 'done') {
    if (lastRound(plan) !== 'followUpsDone') refuse('S4 is done only after Simon says the follow-up questions are done (followups-done, or in the Plan tab)');
    followUpsSettled(plan, 'ask it before S4 is done');
  }
  if (status === 'done' && EXIT_NOTE[id] && !o.note) refuse(`${id} is done with ${EXIT_NOTE[id]}: --note`);
  Object.assign(s, { status, notApplicableReason: o.reason ?? null, decidedBy: status === 'notApplicable' ? o.by : null });
  if (status !== 'notApplicable') s.notApplicableReason = null;
  if (status === 'done') plan.history.push({ at: now.toISOString(), kind: 'stepDone', target: id, text: o.note ?? null, by: 'planner', source: 'planner' });
  return `${id} ${status}`;
}

function ask(plan, workflow, [id], o) {
  const under = (stepId) => plan.steps.find((s) => s.id === stepId).status === 'working';
  let text = o.text;
  let stepId = 'S4';
  if (id?.startsWith('Q-')) {
    text = workflow.questions.find((q) => q.id === id)?.text;
    if (!text) refuse(`${id} is not a base question of workflow ${workflow.name} ${workflow.version}`);
    const next = workflow.questions.find((q) => !plan.questions.some((asked) => asked.id === q.id));
    if (next && next.id !== id) refuse(`ask the base questions in order: ${next.id} comes next (WF-04)`);
    stepId = 'S3';
  } else if (id?.startsWith('F-')) {
    if (plan.steps.find((s) => s.id === 'S3').status !== 'done') refuse('follow-up questions come after every base question is answered (WF-04)');
    if (lastRound(plan) === 'followUpsDone') refuse('Simon said the follow-up questions are done: S4 has no new question after that');
    if (!text) refuse(`${id} needs --text`);
  } else usage('ask needs a question id, Q-NN or F-NN');
  if (plan.waitingFor?.step === stepId) refuse(stillWaiting(plan));
  if (!under(stepId)) refuse(`${stepId} is not under way`);
  plan.questions.push({ id, step: stepId, text, proposed: o.proposed ?? null, options: o.option, blocking: !o['not-blocking'], status: 'open', answer: null, answeredAt: null, source: null });
  return `${id} asked`;
}

function wait(plan, workflow, [kind, approval], o) {
  if (kind === 'approval') return waitApproval(plan, workflow, approval, o.step);
  if (kind !== 'answers' && kind !== 'followUpsDone') usage('wait answers --step S3|S4, wait followUpsDone, or wait approval A1 --step S5');
  const stepId = kind === 'followUpsDone' ? 'S4' : o.step;
  const s = plan.steps.find((x) => x.id === stepId);
  if (!s) usage('wait answers needs --step S3 or S4');
  if (plan.waitingFor) refuse(stillWaiting(plan));
  if (s.status !== 'working') refuse(`${stepId} is not under way`);
  if (kind === 'answers' && stepId === 'S3' && !plan.questions.some((q) => q.step === 'S3' && (q.status === 'open' || q.status === 'later'))) refuse('S3 has no question open or left for later to wait for');
  if (kind === 'answers' && stepId === 'S4' && !plan.questions.some((q) => q.step === 'S4' && q.status === 'open')) refuse('S4 has no question open to wait for: one left for later becomes a decision issue (IDEA-05)');
  if (kind === 'followUpsDone') {
    if (lastRound(plan) === 'followUpsDone') refuse('Simon already said the follow-up questions are done: mark S4 done');
    if (lastRound(plan) === 'moreFollowUps' && !askedSinceMore(plan)) refuse('Simon asked for another follow-up question: ask it before waiting for him to say he is done');
    followUpsSettled(plan, 'wait for its answer before the follow-up questions can end');
  }
  s.status = 'waitingForSimon';
  plan.waitingFor = { kind, step: stepId, approval: null, outputs: [] };
  return `waiting for ${kind} in ${stepId}`;
}

/** Makes the plan wait for Simon's approval of the recorded stack review, in the Plan tab (PS4). */
function waitApproval(plan, workflow, approval, stepId) {
  if (stepId !== REVIEW.step) usage('wait approval A1 --step S5: only the stack review is approved in the Plan tab yet');
  const s = plan.steps.find((x) => x.id === stepId);
  const closing = workflow.steps.find((x) => x.id === stepId)?.approval;
  if (plan.waitingFor) refuse(stillWaiting(plan));
  if (s.status !== 'working') refuse(`${stepId} is not under way`);
  if (approval !== closing) refuse(`${stepId} waits for ${closing}, not ${approval ?? 'nothing'}`);
  if (!plan.outputs.some((o) => o.id === REVIEW.id)) refuse(`record the stack review first: plan-state review --file <path>`);
  s.status = 'waitingForSimon';
  plan.waitingFor = { kind: 'approval', step: stepId, approval, approvalRevision: plan.revision + 1, outputs: [REVIEW.id] };
  return `waiting for ${approval} in ${stepId}`;
}

const sections = ['Problem', 'Users and working model', 'Goals', 'Non-goals', 'Functional requirements',
  'Non-functional requirements', 'Gates', 'Open decisions', 'Verified facts', 'Not yet verified'];

function requirements(text) {
  const blocks = text.split(/^## +/m);
  const header = blocks.shift();
  if (!/^# +\S/m.test(header) || !/Owner.*Status.*Backlog.*Decisions/i.test(header)) refuse('PRD needs a title and header table');
  const parts = [];
  for (const [index, title] of sections.entries()) {
    const lines = (blocks[index] ?? '').trim().split(/\r?\n/);
    if (lines.shift() !== title || !lines.join('').trim()) refuse(`PRD needs a populated ## ${title} section`);
    if (title.endsWith('requirements')) {
      const headings = lines.filter(line => line.startsWith('### '));
      if (!headings.length) refuse(`PRD needs requirement IDs in ${title}`);
      for (const line of headings) {
        const label = line.slice(4).trim();
        const id = /^([A-Z][A-Z0-9-]*-\d+) +\S/.exec(label)?.[1];
        if (!id || parts.some(p => p.id === id)) refuse('PRD requirements need unique IDs like PLT-01');
        parts.push({ id, label });
      }
    }
  }
  return parts;
}

const recording = text => 'prd sha256 ' + createHash('sha256').update(text).digest('hex');

function recordedFile(dir, plan, id, step) {
  const output = plan.outputs.find(o => o.id === id && o.step === step);
  const record = plan.history.findLast(h => h.kind === 'outputRecorded' && h.target === step && h.text?.startsWith(id+' '));
  if (!output || !record) refuse('Missing recorded '+id);
  const raw = readBounded(path.join(dir,output.file), LIMITS.outputFile);
  if (record.text !== id+' sha256 '+createHash('sha256').update(raw).digest('hex')) refuse('Restore the recorded '+id+' before continuing');
  return raw;
}

function approvedInputs(dir, plan) {
  for (const [step,approval] of [['S5','A1'],['S6','A2']]) {
    if (!plan.steps.some(s=>s.id===step && s.status==='done')
      || !plan.history.some(h=>h.kind==='approved' && h.target===approval && h.source==='tab')) refuse('S7 needs '+approval+' approval');
  }
  return {prd:recordedFile(dir,plan,'prd','S6'), layers:JSON.parse(recordedFile(dir,plan,'stack-review','S5')).layers};
}

function publishDecisions(dir, plan, options, now, github) {
  if (plan.waitingFor) refuse(stillWaiting(plan));
  const step = plan.steps.find(s=>s.id==='S7');
  if (step?.status !== 'working' || !options.file) refuse('Decisions need S7 working and --file');
  const {prd,layers} = approvedInputs(dir,plan);
  const folder = path.join(path.dirname(path.dirname(dir)), '.artifacts');
  const draft = path.resolve(options.file);
  if (path.dirname(draft) !== folder || !expect(folder, 'folder')) refuse('Put the private ADR draft directly under the state .artifacts folder');
  const raw = readBounded(draft, LIMITS.outputFile, 'ADR file exceeds 1 MiB', opened => {
    if (opened.nlink !== 1 || opened.uid !== process.getuid() || (opened.mode & 0o7777) !== 0o600) {
      refuse('Use a private ADR file owned by you with mode 0600 and no other links');
    }
  });
  const {snapshot,parts} = decisions(raw,layers,refuse);
  const text = 'adrs sha256 '+createHash('sha256').update(snapshot).digest('hex');
  // With S7 working again, every earlier A3 draft was rejected. Refuse before GitHub or disk writes.
  // save() also enforces this across all approval rounds through the shared RR14 contract.
  if (plan.history.some(h => h.kind === 'outputRecorded' && h.target === 'S7' && h.text === text)) {
    refuse('Revise the rejected architecture decisions before asking for A3 again');
  }
  const prior = plan.outputs.find(o=>o.id==='adrs');
  const pullRequest = options.pr ?? null;
  if (plan.repository.isNew && pullRequest) refuse('New projects keep decisions private');
  if (prior && prior.pullRequest !== pullRequest) refuse('Revise the original PR');
  const head = plan.repository.isNew ? '' : verifyPr({repository:plan.repository,url:pullRequest,branch:options.branch,snapshot,prd,github,refuse});
  const file = 'adrs-'+head+randomBytes(8).toString('hex')+'.json';
  const output = {id:'adrs',step:'S7',title:'Architecture decisions',kind:'files',file,pullRequest,parts};
  plan.outputs = [...plan.outputs.filter(o=>o.id!=='adrs'),output];
  plan.history.push({at:now.toISOString(),kind:'outputRecorded',target:'S7',text,by:'planner',source:'planner'});
  plan.waitingFor = {kind:'approval',step:'S7',approval:'A3',approvalRevision:plan.revision+1,outputs:['adrs']};
  step.status = 'waitingForSimon';
  const target = path.join(dir,file);
  writePrivate(target,snapshot,'wx');
  return {out:'Decisions recorded, waiting for A3',undo:()=>rmSync(target,{force:true})};
}

function readDecisions(dir, plan) {
  const wait = plan.waitingFor;
  if (wait?.step !== 'S7' || wait.approval !== 'A3' || wait.outputs.join() !== 'adrs') refuse('No A3 review pending');
  const {prd,layers} = approvedInputs(dir,plan);
  const snapshot = recordedFile(dir,plan,'adrs','S7');
  const output = plan.outputs.find(o=>o.id==='adrs');
  const {parts} = decisions(snapshot,layers,refuse);
  if (output.kind !== 'files' || (output.pullRequest === null) !== plan.repository.isNew
    || JSON.stringify(parts)!==JSON.stringify(output.parts)) refuse('Restore the recorded ADR review');
  return {prd,snapshot,output};
}

function setupInputs(dir, plan) {
  const {prd,layers}=approvedInputs(dir,plan);
  const approval=plan.history.findLast(h=>h.kind==='approved' && h.target==='A3');
  const output=plan.outputs.find(o=>o.id==='adrs');
  if (!plan.steps.some(s=>s.id==='S7' && s.status==='done') || approval?.by!=='simon'
    || (plan.repository.isNew ? approval.source!=='tab' : approval.source!=='planner' || !output?.pullRequest || approval.text!==output.pullRequest)) {
    refuse('S8 needs completed S7 and verified A3 approval');
  }
  const raw=recordedFile(dir,plan,'adrs','S7');
  return {prd,draft:JSON.parse(decisions(raw,layers,refuse).snapshot)};
}

function verifyDestination(destination, inspectEntry) {
  if (path.resolve(destination)!==destination) refuse('Use a canonical destination path');
  const root=path.parse(destination).root;
  let folder=root;
  for (const part of ['',...destination.slice(root.length).split(path.sep)]) {
    folder=path.join(folder,part);
    const stat=inspectEntry(folder);
    if (!stat) continue;
    if (stat.isSymbolicLink()) refuse('Destination includes a link');
    if (!stat.isDirectory()) refuse('Destination requires a directory');
    if (inspectEntry(path.join(folder,'.git'))) refuse('Destination inside a Git repository');
    if (folder===destination && readdirSync(folder).length) refuse('A new project needs an empty destination');
  }
}

function startSetup(dir,plan,options,inspectEntry) {
  setupInputs(dir,plan);
  const repository=plan.repository;
  const step=plan.steps.find(s=>s.id==='S8');
  if (step.status!=='notStarted' || plan.waitingFor) refuse('Resume the existing S8 work. Do not repeat initial setup.');
  repository.name=setupName(repository,options['repo-name'],refuse);
  if (!repository.isNew && !plan.outputs.find(o=>o.id==='adrs').pullRequest.startsWith('https://github.com/'+repository.name+'/pull/')) refuse('Repository must match the A3 PR');
  repository.path ??= options['repo-path'] ?? null;
  if (!repository.path || !path.isAbsolute(repository.path) || /[\x00-\x1f]/.test(repository.path)
    || (options['repo-path'] && repository.path!==options['repo-path'])) refuse('Confirm the project destination with --repo-path');
  if (repository.isNew) verifyDestination(repository.path,inspectEntry);
  step.status='working';
  return repository.isNew ? 'S8 working. One initial template bootstrap only.' : 'S8 working. Preserve the existing repository.';
}

function setupReview(dir,plan,options,now,github,merging=false) {
  const step=plan.steps.find(s=>s.id==='S8');
  const wait=plan.waitingFor;
  const pending=step?.status==='waitingForSimon' && wait?.approval==='A4' && wait.step==='S8' && wait.outputs.join()==='setup';
  if (!pending && (merging || wait || step?.status!=='working')) refuse('S8 must be working or waiting for A4');
  const inputs=setupInputs(dir,plan);
  const previous=plan.outputs.find(o=>o.id==='setup');
  const recorded=pending ? JSON.parse(recordedFile(dir,plan,'setup','S8')) : null;
  if (pending && (recorded.url!==previous?.pullRequest || (!merging && options.pr!==recorded.url))) refuse('Use the original setup PR');
  const url=merging ? recorded.url : options.pr;
  const receipt=verifySetup({...inputs,plan,repository:plan.repository,url,prior:merging ? recorded : null,github,refuse});
  if (merging) {
    step.status='done';
    plan.waitingFor=null;
    for(const [kind,target] of [['approved','A4'],['stepDone','S8']]) {
      plan.history.push({at:now.toISOString(),kind,target,text:url,by:'simon',source:'planner'});
    }
    return 'Repository setup complete. S8 is approved. Stop here.';
  }
  const snapshot=JSON.stringify(receipt);
  if (Buffer.byteLength(snapshot)>LIMITS.outputFile) refuse('Setup receipt exceeds 1 MiB');
  const file='setup-'+randomBytes(12).toString('hex')+'.json';
  const output={id:'setup',step:'S8',title:'Repository setup',kind:'files',file,pullRequest:url,parts:[]};
  plan.outputs=[...plan.outputs.filter(o=>o.id!=='setup'),output];
  const text='setup sha256 '+createHash('sha256').update(snapshot).digest('hex');
  plan.history.push({at:now.toISOString(),kind:'outputRecorded',target:'S8',text,by:'planner',source:'planner'});
  plan.waitingFor={kind:'approval',step:'S8',approval:'A4',approvalRevision:plan.revision+1,outputs:['setup']};
  step.status='waitingForSimon';
  const target=path.join(dir,file);
  writePrivate(target,snapshot,'wx');
  return {out:'Setup PR recorded. Waiting for Simon’s merge for A4.',undo:()=>rmSync(target,{force:true})};
}

function checkMerge(dir, plan, now, github) {
  if (plan.waitingFor?.approval==='A4') return setupReview(dir,plan,null,now,github,true);
  const {prd,snapshot,output} = readDecisions(dir,plan);
  const expectedHead = /^adrs-([a-f0-9]{40})[a-f0-9]{16}\.json$/.exec(output.file)?.[1];
  if (plan.repository.isNew || !expectedHead) refuse('A3 needs Plan tab approval');
  verifyPr({repository:plan.repository,url:output.pullRequest,expectedHead,snapshot,prd,github,refuse});
  const folder = path.join(dir,'replies');
  if (expect(folder,'folder') && readdirSync(folder).some(name=>name.endsWith('.json'))) refuse('Process pending replies first');
  plan.steps.find(s=>s.id==='S7').status='done';
  plan.waitingFor=null;
  for (const [kind,target] of [['approved','A3'],['stepDone','S7']]) {
    plan.history.push({at:now.toISOString(),kind,target,text:output.pullRequest,by:'simon',source:'planner'});
  }
  return 'Merge verified. S7 is complete.';
}

function checkPrd(planDir, plan) {
  const output = plan.outputs.find(o => o.id === 'prd' && o.step === 'S6' && o.kind === 'document');
  const record = plan.history.findLast(h => h.kind === 'outputRecorded' && h.target === 'S6' && h.text?.startsWith('prd '));
  if (!output || !record || plan.waitingFor.outputs.join() !== 'prd'
    || recording(readBounded(path.join(planDir, output.file), LIMITS.outputFile)) !== record.text) {
    refuse('The PRD does not match the recorded draft. Restore it before processing replies.');
  }
}

// A unique private snapshot makes the plan.json rename the only publication point.
function backlogInputs(dir,plan) {
  setupInputs(dir,plan);
  const approval=plan.history.findLast(h=>h.kind==='approved' && h.target==='A4');
  const output=plan.outputs.find(o=>o.id==='setup');
  if (!plan.steps.some(s=>s.id==='S8' && s.status==='done') || approval?.by!=='simon'
    || approval.source!=='planner' || !output?.pullRequest || approval.text!==output.pullRequest
    || !approval.text.startsWith('https://github.com/'+plan.repository.name+'/pull/')) refuse('S9 requires verified A4');
  const receipt=JSON.parse(recordedFile(dir,plan,'setup','S8'));
  if (receipt.url!==approval.text) refuse('Restore the recorded A4 setup');
}

function approvedSnapshot(dir,plan) {
  backlogInputs(dir,plan);
  const recorded=plan.history.findLastIndex(h=>h.kind==='outputRecorded' && h.target==='S9');
  const decision=plan.history.findLastIndex(h=>h.target==='A5' && ['approved','changesRequested'].includes(h.kind));
  const approval=plan.history[decision];
  if(plan.waitingFor || !plan.steps.some(s=>s.id==='S9' && s.status==='done') ||
    decision<=recorded || approval?.kind!=='approved' || approval.by!=='simon' || approval.source!=='tab' ||
    !plan.history.slice(decision+1).some(h=>h.kind==='stepDone' && h.target==='S9' && h.source==='tab' && h.at===approval.at))
    refuse('S10 needs Plan tab A5 approval of the current draft');
  return recordedFile(dir,plan,'backlog','S9');
}

function boardInputs(dir,plan) {
  const rows=approvedBriefs(approvedSnapshot(dir,plan));
  if(!rows) refuse('Approved draft exceeds board limits. Ask Simon before using backlog --replace-incompatible for a fresh A5.');
  return rows;
}

function finishBoard(dir,plan,options,at,github) {
  const step=plan.steps.find(s=>s.id==='S10');
  if(step?.status!=='working') refuse('S10 must be working');
  const rows=boardInputs(dir,plan);
  const file=path.join(dir,'board.json');
  expect(file,'file');
  const {actions,board}=inspectBoard(plan,rows,options.project,github,at,refuse);
  if(options.preview) return {preview:JSON.stringify(actions)};
  if(actions.length) refuse('Incomplete board for '+actions[0].id+'. Recheck with board --preview.');
  const problems=validate(boardSchema,board);
  if(problems.length) refuse('Invalid board copy',...problems);
  const semantic=boardProblems(board,plan);
  if(semantic.length) refuse(...semantic);
  const text=JSON.stringify(board);
  if(Buffer.byteLength(text)>LIMITS.boardFile) refuse('Board copy exceeds 4 MiB');
  const temp=path.join(dir,'.board-'+randomBytes(12).toString('hex'));
  writePrivate(temp,text,'wx');
  try { renameSync(temp,file); } finally { rmSync(temp,{force:true}); }
  step.status='done';
  plan.history.push({kind:'stepDone',target:'S10',at:at.toISOString(),by:'planner',source:'planner',text:board.project.url});
  return 'Board verified. Open in Factory. Stop before S11.';
}

function publishBacklog(dir,plan,options,now) {
  const step=plan.steps.find(s=>s.id==='S9');
  if(options['replace-incompatible']){
    if(!options.file || !plan.steps.some(s=>s.id==='S10' && s.status==='notStarted')) refuse('Replacement requires --file before S10 starts');
    if(approvedBriefs(approvedSnapshot(dir,plan))) refuse('Cannot replace a compatible approval');
  } else if (plan.waitingFor || step?.status!=='working' || !options.file) refuse('Backlog needs S9 working and --file');
  backlogInputs(dir,plan);
  const draft=path.resolve(options.file);
  if (path.dirname(draft)!==dir) refuse('Put the private backlog draft directly in the plan folder');
  const raw=readBounded(draft,LIMITS.outputFile,'Backlog file exceeds 1 MiB', opened=>{
    if (opened.nlink!==1 || opened.uid!==process.getuid() || (opened.mode & 0o777)!==0o600) {
      refuse('Use a private 0600 backlog draft with no other links');
    }
  });
  const {markdown,parts}=backlog(raw,refuse);
  if (Buffer.byteLength(markdown)>LIMITS.outputFile) refuse('Invalid backlog: exceeds 1 MiB');
  if(!approvedBriefs(markdown)) refuse('Invalid backlog: check board limits on IDs, gates, dependencies and brief sizes');
  const text='backlog sha256 '+createHash('sha256').update(markdown).digest('hex');
  if (plan.history.some(h=>h.kind==='outputRecorded' && h.target==='S9' && h.text===text)) refuse('Revise the rejected backlog before reopening A5');
  const file='backlog-'+randomBytes(12).toString('hex')+'.md';
  const output={id:'backlog',step:'S9',title:'Backlog',kind:'backlog',file,pullRequest:null,parts};
  plan.outputs=[...plan.outputs.filter(o=>o.id!=='backlog'),output];
  plan.history.push({at:now.toISOString(),kind:'outputRecorded',target:'S9',text,by:'planner',source:'planner'});
  plan.waitingFor={kind:'approval',step:'S9',approval:'A5',approvalRevision:plan.revision+1,outputs:['backlog']};
  step.status='waitingForSimon';
  const target=path.join(dir,file);
  writePrivate(target,markdown,'wx');
  return {out:'Backlog recorded. Waiting for A5.',undo:()=>rmSync(target,{force:true})};
}

function publishPrd(planDir, plan, options, now) {
  const step = plan.steps.find(s => s.id === 'S6');
  if (plan.waitingFor) refuse(stillWaiting(plan));
  if (step?.status !== 'working' || !plan.steps.some(s => s.id === 'S5' && s.status === 'done')
    || !plan.history.some(h => h.kind === 'approved' && h.target === 'A1' && h.source === 'tab')) refuse('PRD needs A1 approval and S6 working');
  if (!options.file) usage('prd needs --file <path>');
  const text = readBounded(path.resolve(options.file), LIMITS.outputFile, 'PRD exceeds 1 MiB');
  if (/[\u0000\uFFFD]/.test(text)) refuse('PRD needs UTF-8 Markdown');
  const parts = requirements(text);
  const file = 'prd-' + randomBytes(12).toString('hex') + '.md';
  const output = { id: 'prd', title: 'Product requirements document', step: 'S6', kind: 'document', file, pullRequest: null, parts };
  plan.outputs = [...plan.outputs.filter(o => o.id !== 'prd'), output];
  plan.history.push({ at: now.toISOString(), kind: 'outputRecorded', target: 'S6', text: recording(text), by: 'planner', source: 'planner' });
  step.status = 'waitingForSimon';
  plan.waitingFor = { kind: 'approval', step: 'S6', approval: 'A2', approvalRevision: plan.revision + 1, outputs: ['prd'] };
  const snapshot = path.join(planDir, file);
  writePrivate(snapshot, text, 'wx');
  return { out: 'PRD recorded, waiting for A2', undo: () => rmSync(snapshot, {force:true}) };
}

/** Checks the planner's stack review, saves it privately as stack-review.json, then records it as the S5 output (PS1 to PS3). */
function review(planDir, plan, o, now) {
  if (!o.file) usage('review needs --file <path>, the stack review drafted outside the plan folder');
  const s = plan.steps.find((x) => x.id === REVIEW.step);
  if (plan.waitingFor) refuse(stillWaiting(plan));
  if (s.status !== 'working') refuse(`the stack review is recorded in ${REVIEW.step}, which is ${s.status === 'done' ? 'done' : 'not working'}`);
  const file = path.resolve(o.file);
  const tooLarge = 'the stack review is larger than 1 MiB';
  let text;
  try { text = readBounded(file, LIMITS.outputFile, tooLarge); } catch (error) {
    if (error instanceof Refusal && error.message.endsWith(' is a link')) refuse('the stack review must be a plain file, not a link');
    if (error instanceof Refusal && error.message.endsWith(tooLarge)) refuse(tooLarge);
    throw error;
  }
  let reviewed;
  try { reviewed = JSON.parse(text); } catch (error) { refuse(`the stack review could not be read as JSON: ${error.message}`); }
  const shape = validate(stackReviewSchema, reviewed);
  if (shape.length) refuse('the stack review does not match its schema:', ...shape);
  const output = { id: REVIEW.id, step: REVIEW.step, title: 'Stack review', kind: 'stackReview', file: REVIEW.file, pullRequest: null, parts: STACK_LAYERS.map((p) => ({ ...p })) };
  const problems = stackReviewProblems(reviewed, { ...plan, outputs: [...plan.outputs.filter((x) => x.id !== REVIEW.id), output] }, output);
  if (problems.length) refuse(...problems);
  expect(planDir, 'folder');
  const today = now.toISOString().slice(0, 10);
  if (reviewed.facts.some(f => f.checkedAt !== today)) refuse(`checkedAt must be ${today} (UTC). Recheck the facts.`);
  const written = `${JSON.stringify(reviewed, null, 2)}\n`;
  if (Buffer.byteLength(written) > LIMITS.outputFile) refuse(tooLarge);
  // The file first, then the revision that names it (PS2); the plan rules need the file there when the plan is saved.
  // The last recorded file is kept aside until the save succeeds, and put back if it fails.
  const final = path.join(planDir, REVIEW.file);
  const suffix = randomBytes(6).toString('hex');
  const temporary = path.join(planDir, `.${REVIEW.file}.${suffix}.tmp`);
  const kept = path.join(planDir, `.${REVIEW.file}.${suffix}.kept`);
  const hadOne = expect(final, 'file');
  const pending = path.join(planDir, PENDING);
  // Written before the file changes and removed once the plan is saved, so a crash in between is undone by the next
  // command (recoverReview).
  const marker = path.join(planDir, `.${REVIEW.file}.${suffix}.marker`);
  writePrivate(marker, JSON.stringify({ revision: plan.revision, kept: hadOne ? path.basename(kept) : null }), 'wx');
  try { linkSync(marker, pending); } finally { rmSync(marker, { force: true }); } // Whole or not there at all.
  const undo = () => {
    if (hadOne) renameSync(kept, final);
    else rmSync(final, { force: true });
    rmSync(pending, { force: true });
  };
  try {
    writePrivate(temporary, written, 'wx');
    if (hadOne) linkSync(final, kept);
    renameSync(temporary, final);
  } catch (error) {
    rmSync(temporary, { force: true });
    if (!hadOne || existsSync(kept)) undo();
    throw error;
  }
  plan.outputs = [...plan.outputs.filter((x) => x.id !== REVIEW.id), output];
  // What was written, so the plan rules can tell a revised review from a rejected one (PS4, Switchboard RR3).
  const sha256 = createHash('sha256').update(written).digest('hex');
  plan.history.push({ at: now.toISOString(), kind: 'outputRecorded', target: REVIEW.step, text: `${REVIEW.id} sha256 ${sha256}`, by: 'planner', source: 'planner' });
  return {
    out: 'stack review recorded',
    undo,
    keep: () => { rmSync(kept, { force: true }); rmSync(pending, { force: true }); },
  };
}

/** Whether replies/ holds an answer or "follow-ups done" from the Plan tab, written at this revision,
 * not yet recorded (one written at an earlier revision is refused by replies anyway). */
function tabRepliesWaiting(planDir, revision) {
  const folder = path.join(planDir, 'replies');
  return expect(folder, 'folder') && readdirSync(folder).some((name) => new RegExp(`^(?:[QF]-[0-9]+|S[0-9]+)-r${revision}\\.json$`).test(name));
}

function answer(planDir, plan, [id], o, now) {
  if (!/^[QF]-[0-9]{2}$/.test(id ?? '')) usage('answer needs a question id, Q-NN or F-NN: approvals are given only in the Plan tab');
  if (plan.questions.some(q=>q.id===id && q.step==='S8')) refuse('Answer S8 only in the Plan tab');
  const status = o.status ?? 'answered';
  if (!['answered', 'later', 'notApplicable'].includes(status)) usage('--status must be answered, later or notApplicable');
  const kind = status === 'answered' ? 'answer' : status;
  if (kind !== 'later' && !o.text) refuse(`${id} needs --text`);
  return fromTerminal(planDir, plan, { kind, target: id, text: kind === 'later' ? null : o.text }, now);
}

/** Simon says in the terminal that the follow-up questions are done. */
const followUpsDone = (planDir, plan, now) => fromTerminal(planDir, plan, { kind: 'followUpsDone', target: 'S4', text: null }, now);

/** Simon asks in the terminal for another follow-up question instead of saying they are done. */
function moreFollowUps(planDir, plan, o, now) {
  if (!o.text) refuse('more-follow-ups needs --text with the question Simon wants asked');
  return fromTerminal(planDir, plan, { kind: 'moreFollowUps', target: 'S4', text: o.text }, now);
}

/** Simon's last word on a round of follow-up questions: "done" or "more", or null before either. */
const lastRound = (plan) => plan.history.findLast((h) => h.by === 'simon' && h.target === 'S4' && (h.kind === 'followUpsDone' || h.kind === 'moreFollowUps'))?.kind ?? null;

/** Whether a follow-up question was asked after Simon's last "more follow-ups": none is open when the
 * wait for "done" starts, so one asked since then has been answered since. */
function askedSinceMore(plan) {
  const more = plan.history.findLast((h) => h.by === 'simon' && h.target === 'S4' && h.kind === 'moreFollowUps');
  return plan.questions.some((q) => q.step === 'S4' && q.answeredAt !== null && moment(q.answeredAt) > moment(more.at));
}

/** Records a reply Simon typed in the terminal exactly as the same reply from the Plan tab would be. */
function fromTerminal(planDir, plan, { kind, target, text }, now) {
  if (tabRepliesWaiting(planDir, plan.revision)) refuse('Simon has replies waiting from the Plan tab: run replies first, then record this answer');
  const reply = { planId: plan.id, revision: plan.revision, at: now.toISOString(), source: 'terminal', kind, target, text, part: null };
  const problems = replyProblems(reply, plan);
  if (problems.length) refuse(...problems);
  apply(plan, reply);
  return `${target}: ${HISTORY[kind]}`;
}

/** Acts on every reply waiting in replies/, in the order Simon gave them, then sets each aside in
 * replies/done/. Replies written while Simon saw the same revision are all checked against it; each
 * acts only under its contract name (<target>-r<revision>.json), so a question gets one reply per revision. */
function replies(planDir, plan) {
  const wait = plan.waitingFor;
  if (wait?.approval==='A5' && wait.step==='S9' && wait.outputs.join()==='backlog') {
    backlogInputs(planDir,plan);
    recordedFile(planDir,plan,'backlog','S9');
  }
  else if (wait?.approval === 'A4' && wait.step==='S8' && wait.outputs.join()==='setup') recordedFile(planDir,plan,'setup','S8');
  else if (wait?.step === 'S7' && wait.approval === 'A3' && wait.outputs.join() === 'adrs') readDecisions(planDir,plan);
  else if (wait?.step === 'S6' && wait.approval === 'A2') checkPrd(planDir, plan);
  else if (wait?.kind === 'approval' && (wait.step !== REVIEW.step || wait.approval !== 'A1')) {
    refuse('only S5/A1, S6/A2, S7/A3 the S8/A4 setup PR and S9/A5 are supported: leaving replies for the later approval skill');
  }
  const folder = path.join(planDir, 'replies');
  expect(folder, 'folder');
  expect(path.join(folder, 'done'), 'folder');
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.json')) : [];
  for (const name of names) expect(path.join(folder, name), 'file');
  if (!names.length) return { report: ['no replies'], names };
  const asSeen = structuredClone(plan);
  const report = [];
  const readable = [];
  const unreadable = [];
  for (const name of names) {
    const reply = readReply(path.join(folder, name));
    if (reply === null) { report.push(`${name}: could not be read`); unreadable.push(name); }
    else if (name !== replyFileName(reply, name.match(/^comment-[0-9]+-([0-9a-f]{8})\.json$/)?.[1] ?? '00000000')) { report.push(`${name}: not named as Switchboard names a reply, so set aside`); unreadable.push(name); }
    else readable.push({ name, reply });
  }
  readable.sort((a, b) => moment(a.reply.at) - moment(b.reply.at) || a.name.localeCompare(b.name));
  const accepted = [];
  let changed = false;
  for (const { reply } of readable) {
    if (plan.history.some((h) => alreadyRecorded(h, reply))) { report.push(`${reply.target}: already recorded`); continue; }
    changed = true;
    // A prior decision in this batch may already have closed the approval wait.
    const problems = replyProblems(reply, asSeen.waitingFor?.kind === 'approval' ? plan : asSeen);
    if (reply.target === 'A4') problems.push('Only Simon’s verified merge completes A4');
    if (reply.kind === 'approve' && reply.target === 'A3' && !plan.repository.isNew) problems.push('Merge the reviewed PR for A3');
    if (problems.length) {
      plan.history.push({ at: reply.at, kind: 'refused', target: reply.target, text: problems[0], by: 'simon', source: reply.source });
      report.push(`${reply.target}: refused, ${problems[0]}`);
    } else {
      apply(plan, reply);
      accepted.push(reply);
      report.push(`${reply.target}: ${HISTORY[reply.kind]}`);
    }
  }
  const next = nextAction(plan, accepted, asSeen.waitingFor);
  if (next) report.push(next);
  return { report, names: [...unreadable, ...readable.map((r) => r.name)], changed };
}

/** Summarise accepted replies only. A successful save precedes printing this line. */
function nextAction(plan, accepted, wait) {
  const has = kind => accepted.some(reply => reply.kind === kind);
  if (wait?.approval==='A5') return has('approve') ? 'Backlog approved. S9 complete. Stop before S10.' : has('requestChanges') ? 'Revise the backlog for A5.' : null;
  if (wait?.approval === 'A3') return has('approve') ? 'Architecture decisions approved. S7 is complete.' : has('requestChanges') ? 'Revise the decisions for A3.' : null;
  if (wait?.approval === 'A2') {
    if (has('approve')) return 'You approved the PRD. S6 is complete.';
    if (has('requestChanges')) return 'You asked for changes. Next: revising the PRD for A2.';
    return null;
  }
  if (has('approve')) return 'You approved the tech stack. Next: writing the PRD (S6).';
  if (has('requestChanges')) return 'You asked for changes. Next: revising the stack review for A1.';
  if (has('followUpsDone')) return 'No more questions. Next: writing the stack review.';
  if (has('moreFollowUps')) return 'Next: preparing another follow-up question for the Plan tab.';
  if (!accepted.length || wait?.kind !== 'answers') return null;
  if (wait.step==='S8') return 'Read the setup reply. Recheck repository readiness before continuing.';
  const count = accepted.length;
  const left = plan.questions.filter(q => q.step === wait.step && (q.status === 'open' || (wait.step === 'S3' && q.status === 'later'))).length;
  const next = left ? left + ' ' + (left === 1 ? 'question remains' : 'questions remain') + ' in the Plan tab'
    : wait.step === 'S3' ? 'checking which follow-up questions are needed' : 'checking whether the follow-up questions are complete';
  return 'Read ' + count + (count === 1 ? ' answer' : ' answers') + '. Next: ' + next + '.';
}

/** A reply in replies/, or null if it is too large, not JSON or not a reply. */
function readReply(file) {
  try {
    const reply = JSON.parse(readBounded(file, LIMITS.replyFile));
    // The reply schema requires source "tab" for every file, including approval decisions.
    return validate(replySchema, reply).length ? null : reply;
  } catch (error) {
    if (error instanceof Refusal || error instanceof SyntaxError) return null;
    throw error;
  }
}

/** A history entry made from this reply by an earlier run: acted on, or refused. */
const alreadyRecorded = (h, reply) => h.by === 'simon' && h.at === reply.at && h.target === reply.target && h.source === reply.source
  && (h.kind === 'refused' || (h.kind === HISTORY[reply.kind] && h.text === historyText(reply)));

/** Moves a file into a folder without ever replacing a file there: a hard link fails if the name is
 * taken, and then the file goes beside it under a unique name. */
function moveWithoutReplacing(file, folder, name) {
  for (let attempt = 0; ; attempt++) {
    const target = attempt === 0 ? name : `${name.slice(0, -'.json'.length)}-${randomBytes(8).toString('hex')}.json`;
    try { linkSync(file, path.join(folder, target)); break; } catch (error) { if (error.code !== 'EEXIST' || attempt > 8) throw error; }
  }
  unlinkSync(file);
}

function setAside(planDir, names) {
  const done = path.join(planDir, 'replies', 'done');
  expect(path.dirname(done), 'folder');
  if (!expect(done, 'folder')) mkdirSync(done, { mode: 0o700 });
  for (const name of names) {
    expect(done, 'folder');
    moveWithoutReplacing(path.join(planDir, 'replies', name), done, name);
  }
}

/** Internals the tests drive directly, to simulate two commands overlapping. */
export const forTests = { load, save, lock };

export function run(argv, { now = () => new Date(), stateDir = process.env.Switchboard__StateDirectory ?? path.join(homedir(), '.switchboard'), beforeSave = () => {}, github = githubRead, inspectEntry = entry=>lstatSync(entry,{throwIfNoEntry:false}) } = {}) {
  try {
    const [command, ...rest] = argv;
    const { positional, options } = parse(rest);
    if (!['start', 'step', 'ask', 'wait', 'answer', 'followups-done', 'more-follow-ups', 'review', 'prd', 'decisions', 'setup-confirm', 'setup-ready', 'setup', 'backlog', 'board', 'check-merge', 'replies'].includes(command)) usage(`unknown command ${command ?? '(none)'}`);
    if (!options.plan) usage('--plan <folder> is required');
    const planDir = path.resolve(options.plan);
    anchored(planDir, stateDir);
    expect(planDir, 'folder');
    const at = now();
    if (command === 'start') return { code: 0, out: start(planDir, options, at) };
    if (!existsSync(path.join(planDir, 'plan.json'))) refuse(`${planDir} has no plan.json: start the plan first`);
    const release = lock(planDir);
    try { return change(command, planDir, positional, options, at, beforeSave, github, inspectEntry); } finally { release(); }
  } catch (error) {
    if (error instanceof Refusal) return { code: error.code, out: error.message };
    throw error;
  }
}

/** beforeSave: a test seam, run just before plan.json is saved. */
function change(command, planDir, positional, options, at, beforeSave, github, inspectEntry) {
  const { plan, workflow, seen } = load(planDir);
  if (command === 'replies') {
    const { report, names, changed } = replies(planDir, plan);
    if (changed) report.push(save(planDir, plan, workflow, at, seen));
    try { if (names.length) setAside(planDir, names); } catch (error) { report.push(`warning: could not set aside the replies (${error.code ?? error.message}): run replies again once replies/done is a folder`); }
    return { code: 0, out: report.join('\n') };
  }
  if (command==='step' && positional[0]==='S10' && positional[1]==='working') boardInputs(planDir,plan);
  if (command==='step' && positional[0]==='S9' && positional[1]==='working') backlogInputs(planDir,plan);
  if (command==='setup-confirm' || command==='setup-ready') setupInputs(planDir,plan);
  const done = {
    'setup-confirm': () => setupReadiness(plan,true,false,github,refuse),
    'setup-ready': () => setupReadiness(plan,false,options['before-create'],github,refuse),
    board: () => finishBoard(planDir,plan,options,at,github),
    backlog: () => publishBacklog(planDir,plan,options,at),
    setup: () => setupReview(planDir,plan,options,at,github),
    decisions: () => publishDecisions(planDir,plan,options,at,github), 'check-merge': () => checkMerge(planDir,plan,at,github), prd: () => publishPrd(planDir, plan, options, at), step: () => positional[0]==='S8' && positional[1]==='working' ? startSetup(planDir,plan,options,inspectEntry) : step(plan, workflow, positional, options, at), ask: () => ask(plan, workflow, positional, options), wait: () => wait(plan, workflow, positional, options), review: () => review(planDir, plan, options, at), answer: () => answer(planDir, plan, positional, options, at), 'followups-done': () => followUpsDone(planDir, plan, at), 'more-follow-ups': () => moreFollowUps(planDir, plan, options, at) }[command]();
  if(done.preview!==undefined) return {code:0,out:done.preview};
  const { out, undo = () => {}, keep = () => {} } = typeof done === 'string' ? { out: done } : done;
  let saved;
  try {
    beforeSave();
    saved = save(planDir, plan, workflow, at, seen);
  } catch (error) {
    undo(); // A file written for this change never stays without the revision that names it.
    throw error;
  }
  keep();
  return { code: 0, out: `${out}; ${saved}` };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { code, out } = run(process.argv.slice(2));
  (code === 0 ? process.stdout : process.stderr).write(`${out}\n`);
  process.exitCode = code;
}
