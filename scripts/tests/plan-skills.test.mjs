// Rules every planner skill keeps (Switchboard Plan PRD SKL-10 to SKL-13, issue #169), each checked across
// every planner skill, so a new skill is covered as soon as it is added to SKILLS.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { run } from '../../plan/scripts/plan-state.mjs';
import { validate } from '../../plan/contracts/json-schema-lite.mjs';
import { planProblems, replyFileName } from '../../plan/contracts/plan-contracts.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const SKILLS = ['plan', 'plan-intake', 'plan-stack', 'plan-prd', 'plan-repo-setup', 'plan-agent-instructions','plan-backlog'];
// Skills that run S1 to S4: they start plans and record answers typed in the terminal.
const INTAKE = ['plan', 'plan-intake'];
const NOTICE = 'Simon replied in the Plan tab. Read the plan state file.';
const workflow = JSON.parse(readFileSync(path.join(root, 'plan/workflow.json'), 'utf8'));
const schema = JSON.parse(readFileSync(path.join(root, 'plan/contracts/plan-state.schema.json'), 'utf8'));
const COMMANDS = [...run([]).out.matchAll(/^ {2}([a-z][a-z-]*)\b/gm)].map((m) => m[1]);

/** The skill's own instructions: SKILL.md and its references, not the workflow file it reads. */
function texts(skill) {
  const folder = path.join(root, skill);
  const references = path.join(folder, 'references');
  const files = ['SKILL.md', ...(existsSync(references) ? readdirSync(references).filter((f) => f.endsWith('.md')).map((f) => path.join('references', f)) : [])];
  return files.map((file) => ({ file: `${skill}/${file}`, text: readFileSync(path.join(folder, file), 'utf8') }));
}
const all = (skill) => texts(skill).map((t) => t.text).join('\n');

test('the writer lists its commands', () => {
  assert.deepEqual(COMMANDS, ['start', 'step', 'ask', 'wait', 'answer', 'followups-done', 'more-follow-ups', 'prd', 'decisions', 'setup-confirm', 'setup-ready', 'setup', 'backlog', 'board', 'check-merge', 'review', 'replies']);
});

for (const skill of SKILLS) {
  test(`${skill}: is a skill named after its folder, with Codex metadata`, () => {
    const skillMd = readFileSync(path.join(root, skill, 'SKILL.md'), 'utf8');
    assert.match(skillMd, new RegExp(`^---\\nname: ${skill}\\ndescription: "(?:[^"\\\\]|\\\\.){40,}"\\n`));
    assert.ok(existsSync(path.join(root, skill, 'agents', 'openai.yaml')));
  });

  test(`${skill}: keeps no list of steps or questions, and reads the plan's recorded workflow copy (SKL-10)`, () => {
    for (const { file, text } of texts(skill)) {
      for (const q of workflow.questions) assert.ok(!text.includes(q.text), `${file} copies ${q.id}`);
    }
    assert.match(all(skill), /plans\/_workflows\/<name>-<version>\.json/);
  });

  test(`${skill}: changes plan state only through the writer, with commands it has (SKL-13, ADR 0002)`, () => {
    const text = all(skill);
    assert.match(text, /[Nn]ever edit `plan\.json`/);
    assert.doesNotMatch(text, /jq\b[^\n]*plan\.json|>\s*\S*plan\.json/);
    const used = [...text.matchAll(/\bplan-state(?:\.mjs)? ([a-z][a-z-]*)/g)].map((m) => m[1]);
    assert.ok(used.length > 0, 'names the writer commands it uses');
    for (const command of used) assert.ok(COMMANDS.includes(command), `${skill} uses ${command}, which the writer does not have`);
  });

  test(`${skill}: runs the writer by its absolute installed path, the command Switchboard allows (ADR 0002)`, () => {
    const text = all(skill);
    const paths = [...text.matchAll(/node ([^`\s"]*plan-state\.mjs)/g)].map((m) => m[1]);
    assert.ok(paths.length > 0);
    for (const p of paths) {
      assert.ok(p.startsWith('<skills>/'), `${skill} gives ${p}, not <skills>/plan/scripts/plan-state.mjs`);
      assert.ok(existsSync(path.join(root, p.slice('<skills>/'.length))), `${p} with <skills> as the skills folder`);
    }
    assert.match(text, /absolute path/);
  });

  test(`${skill}: acts on the fixed notice line by running replies`, () => {
    const text = all(skill);
    assert.ok(text.includes(NOTICE), 'quotes the notice line exactly');
    assert.match(text, /plan-state(?:\.mjs)? replies/);
  });
}

for (const skill of INTAKE) {
  test(`${skill}: starts a plan Switchboard started from its start file, never retyping the idea (Switchboard #170)`, () => {
    const text = all(skill);
    assert.match(text, /Switchboard started/);
    assert.match(text, /plan-state(?:\.mjs)? start --from/);
  });

  test(`${skill}: records terminal answers with the writer`, () => {
    const text = all(skill);
    assert.match(text, /plan-state(?:\.mjs)? answer/);
    assert.match(text, /plan-state(?:\.mjs)? followups-done/);
    assert.match(text, /plan-state(?:\.mjs)? more-follow-ups/);
  });
}

/** Writes a reply as Switchboard does from the Plan tab: plan-tab <kind> <target> ["text"]. */
function tabReply(planDir, [kind, target, text = null], at) {
  const plan = JSON.parse(readFileSync(path.join(planDir, 'plan.json'), 'utf8'));
  const reply = { schemaVersion: 1, planId: plan.id, revision: plan.revision, at: at.toISOString(), source: 'tab', kind, target, text, part: null };
  mkdirSync(path.join(planDir, 'replies'), { recursive: true });
  writeFileSync(path.join(planDir, 'replies', replyFileName(reply)), JSON.stringify(reply));
}

/** Splits one shell line into words, keeping quoted text together. */
const words = (line) => [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]);

test('plan-intake: its sample run on a fixture repository leaves a sound plan after every command (issue #169)', () => {
  const sample = readFileSync(path.join(root, 'plan-intake/references/sample-run.md'), 'utf8');
  const block = sample.match(/```sh\n([\s\S]*?)```/)[1];
  const lines = block.split('\n').map((l) => l.trim()).filter((l) => l.startsWith('plan-state ') || l.startsWith('plan-tab '));
  mkdirSync(path.join(root, '.artifacts'), { recursive: true });
  const scratch = mkdtempSync(path.join(root, '.artifacts', 'plan-skills-'));
  after(() => rmSync(scratch, { recursive: true, force: true }));
  const planDir = path.join(scratch, 'plans', 'plant-care');
  const repo = path.join(root, 'scripts/tests/fixtures/plan-intake-repo');
  let clock = Date.parse('2026-12-15T09:00:00Z');
  const asked = [];
  for (const line of lines) {
    if (line.startsWith('plan-tab ')) { tabReply(planDir, words(line).slice(1), new Date((clock += 60_000))); continue; }
    const [command, comment] = line.split(/\s+#\s*/);
    const args = words(command.replaceAll('$REPO', repo)).slice(1);
    const before = existsSync(path.join(planDir, 'plan.json')) ? readFileSync(path.join(planDir, 'plan.json'), 'utf8') : null;
    const result = run([...args, '--plan', planDir], { now: () => new Date((clock += 60_000)), stateDir: scratch });
    if (comment?.startsWith('refused')) {
      assert.notEqual(result.code, 0, `${line} should be refused`);
      assert.equal(readFileSync(path.join(planDir, 'plan.json'), 'utf8'), before, 'a refused command changes nothing');
      continue;
    }
    assert.equal(result.code, 0, `${line}\n${result.out}`);
    const plan = JSON.parse(readFileSync(path.join(planDir, 'plan.json'), 'utf8'));
    assert.deepEqual([...validate(schema, plan), ...planProblems(plan, workflow, readdirSync(planDir))], [], line);
    if (args[0] === 'ask') asked.push(args[1]);
  }
  const firstFollowUp = asked.findIndex((id) => id.startsWith('F-'));
  assert.deepEqual(asked.slice(0, firstFollowUp), workflow.questions.map((q) => q.id), 'every base question, in order, before any follow-up (WF-04)');
  assert.ok(firstFollowUp > 0, 'the sample asks follow-up questions');
  const plan = JSON.parse(readFileSync(path.join(planDir, 'plan.json'), 'utf8'));
  assert.deepEqual(plan.steps.slice(0, 5).map((s) => s.status), ['done', 'done', 'done', 'done', 'notStarted']);
  assert.ok(plan.questions.some((q) => !q.blocking), 'a question that does not block is recorded as such (IDEA-05)');
  assert.ok(plan.history.some((h) => h.source === 'tab' && h.kind === 'followUpsDone'), 'S4 ends from the Plan tab alone');
  assert.ok(plan.history.some((h) => h.kind === 'moreFollowUps'), 'Simon asks for one more question instead of saying done');
  assert.ok(plan.questions.filter((q) => q.step === 'S3' && q.source === 'tab').length >= 2, 'two questions left for later are answered in turn');
});

// Simon, 2026-12-16: "I NO LONGER WANT ANYTHING IN THE TERMINAL". The planner sends him to the Plan tab, where he
// answers one question at a time; it never lists the questions for him to answer in its terminal. An answer he
// types there anyway is still recorded (the writer's terminal commands stay), but it is never asked for.
const NEVER_IN_THE_TERMINAL = [
  [/in the Plan tab or (in )?the terminal/i, 'offers the terminal as a place to reply'],
  [/(show|list) the (follow-up )?questions in the terminal/i, 'lists the questions in the terminal'],
  [/some in the terminal/i, 'shows answering in the terminal as a normal way'],
  [/take any correction/i, 'waits in the terminal for a correction'],
  [/tell him it blocks the plan/i, 'warns in the terminal before a blocking question is left for later'],
  [/shows the questions/i, 'shows the questions in the terminal'],
  [/confirm or change/i, 'promises a "confirm or change" display the Plan tab does not have'],
  [/\(from the repository\)"/i, 'adds a note to an option, which would become part of Simon\'s answer'],
];
for (const skill of SKILLS) {
  for (const { file, text } of texts(skill)) {
    test(`${file}: never asks Simon to reply in the terminal`, () => {
      const flat = text.replace(/\s+/g, ' ');
      for (const [pattern, why] of NEVER_IN_THE_TERMINAL) assert.ok(!pattern.test(flat), `${file} ${why}`);
    });
  }
}

/** One step's section of plan-intake/SKILL.md, from its heading to the next. */
function section(step) {
  const skill = readFileSync(path.join(root, 'plan-intake', 'SKILL.md'), 'utf8');
  const start = skill.indexOf(`## ${step}:`);
  assert.ok(start >= 0, `no ${step} section`);
  const end = skill.indexOf('\n## ', start + 1);
  return skill.slice(start, end < 0 ? undefined : end).replace(/\s+/g, ' ');
}

// The sample run is the reference a planner copies: each proposed answer is also the first option, word for word, and
// each follow-up question that blocks the plan says so (Codex and local review of custom-skills #57).
test('plan-intake sample run: a proposed answer is the first option, and a blocking follow-up says it blocks', () => {
  const sample = readFileSync(path.join(root, 'plan-intake', 'references', 'sample-run.md'), 'utf8');
  const asks = sample.split('\n').filter((line) => line.startsWith('plan-state ask '));
  for (const line of asks.filter((l) => l.includes('--proposed'))) {
    const proposed = line.match(/--proposed "([^"(]+?)\s*(?:\(|")/)[1].trim();
    const first = line.match(/--option "([^"]+)"/)[1];
    assert.equal(first, proposed, line);
  }
  for (const line of asks.filter((l) => /ask F-/.test(l))) {
    // The ending appears exactly on the questions that block (local review of #57).
    if (line.includes('--not-blocking')) assert.doesNotMatch(line, /This blocks the plan/, line);
    else assert.match(line, /\(This blocks the plan\.\)"/, line);
  }
});

for (const skill of INTAKE) {
  const flat = () => readFileSync(path.join(root, skill, 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  test(`${skill}: the no-terminal rule leaves S1 by hand alone (idea, repository, plan id), where no Plan tab exists yet`, () => {
    assert.match(flat(), /started by hand[^.]*S1[^.]*idea, repository and plan id/i);
  });
  test(`${skill}: the Plan tab rule wins over an older recorded workflow copy`, () => {
    assert.match(flat(), /Plan tab rule wins over[^.]*recorded copy/i);
  });
  test(`${skill}: the stop message may name the questions the repository already answers`, () => {
    assert.match(flat(), /which questions the repository already answers/i);
  });
}

for (const [step, rule] of [
  ['S3', /Answer them in the Plan tab, one at a time\./],
  ['S4', /Answer them in the Plan tab, one at a time\./],
  ['S3', /proposed answer[^.]*first option/i],
  ['S3', /which questions the repository already answers/i],
  ['S4', /leave(s)? (out )?that ending/i],
  ['S4', /\(This blocks the plan\.\)/],
  ['S3', /each time it waits again[^.]*Plan tab/i],
]) {
  test(`plan-intake ${step}: ${rule.source}`, () => assert.match(section(step), rule));
}

test('PTC12 intake relays the accepted count and next action once', () => {
  assert.match(readFileSync('plan-intake/SKILL.md', 'utf8'), /one-line summary.*accepted.*next action/i);
});

test('ADR5 separates the five pre-merge checks from Simon’s A3 decision', () => {
  const procedure = readFileSync(path.join(root, 'plan/references/decisions.md'), 'utf8');
  for (const check of ['Branch Name','PR Title (Conventional Commits)','CI Required','Security Audit Required','Codex Review']) {
    assert.ok(procedure.includes(check), 'missing required check '+check);
  }
  assert.match(procedure,/Simon’s verified merge is the A3 approval signal/);
  assert.match(procedure,/Never recommend merging/i);
  assert.match(procedure,/significant findings/i);
});

test('RSU1 RSU2 RSU3 RSU4 RSU5 one foundation exception and one protected project PR',()=>{
  const setup=all('plan-repo-setup'), instructions=all('plan-agent-instructions');
  for(const term of ['plan-repo-setup','plan-agent-instructions','Never start S9']) assert.ok(all('plan').includes(term),term);
  for(const term of ['repository-bootstrap','simonholmes001/project-template','scripts/new-project.sh','apply-template.sh','--profile repo-only','private','empty','existing repository','initial','main','five','scripts/setup-hooks.sh','scripts/test.sh','A3','plan-state step S8 working','plan-agent-instructions']) assert.ok(setup.includes(term),term);
  for(const term of ['docs/PRD.md','docs/adr/README.md','AGENTS.md','CLAUDE.md','.claude/skills/','chore/plan-setup','coverage','return','changeset','approval','global','secrets','plan-state setup','plan-state check-merge','Never start S9']) assert.ok(instructions.includes(term),term);
});

test('SRP6 distinguishes a resumed new-project plan from a pre-existing repository',()=>{
  assert.match(all('plan-repo-setup'),/repository\.isNew remains true/);
});

test('PUB2 PUB3 publish only on request, reconcile existing work and verify the board',()=>{
  for (const term of ['gh-project-ops','plan-state step S10 working','sub_issues','closed issues','duplicate','plan-state board --project','Stop before S11']) assert.ok(all('plan-backlog').includes(term),term);
});
