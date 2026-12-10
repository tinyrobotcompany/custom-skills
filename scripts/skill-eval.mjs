#!/usr/bin/env node
import {runCli} from './skill-eval/harness.mjs';
try {
  await runCli(process.argv.slice(2));
} catch(error) {
  console.error('skill-eval:',error.message);
  process.exitCode=1;
}
