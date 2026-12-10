import { test } from "node:test";
import assert from "node:assert/strict";
import { SETTING_HELP, V2_ONLY_TOPICS, type HelpTopic } from "../content/settings";
import { boardFor, ROW_EXAMPLES, rowOf } from "../content/lessons/chartExamples";
import { LESSONS_V1, LESSONS_V2 } from "../lib/lessons";
import { chartCategory } from "../lib/bot/chartCategory";
import { parseCards } from "../lib/poker/cards";
import { getProgress, markDone } from "../lib/server/progress";

test("v1: 8 lessons, numbered in order, about 20 minutes in all", () => {
  assert.deepEqual(LESSONS_V1.map((l) => l.n), [1, 2, 3, 4, 5, 6, 7, 8]);
  const minutes = LESSONS_V1.reduce((a, l) => a + l.minutes, 0);
  assert.ok(minutes >= 18 && minutes <= 24, `${minutes} minutes`);
});

test("v2: lessons 1-4, then the strategy chart, then short stacks (Jerome, Dec 10)", () => {
  assert.deepEqual(LESSONS_V2.map((l) => [l.n, l.id]), [
    [1, "hand"], [2, "position"], [3, "startingHands"], [4, "potOdds"], [5, "chart"], [6, "shortStacks"],
  ]);
});

test("every setting's ? panel points at a lesson that explains it, in its own lesson list", () => {
  for (const [topic, help] of Object.entries(SETTING_HELP)) {
    const lessons = V2_ONLY_TOPICS.includes(topic as HelpTopic) ? LESSONS_V2 : LESSONS_V1;
    const lesson = lessons.find((l) => l.n === help.lesson);
    assert.ok(lesson, `${topic} points at lesson ${help.lesson}`);
    assert.ok(lesson.covers.length > 0, `${topic}: lesson ${help.lesson} covers no settings`);
  }
  assert.equal(LESSONS_V2[SETTING_HELP.ranges.lesson - 1].id, "startingHands", "starting hands is lesson 3 in both lists");
});

test("the chart lesson's example hands land in the rows it says, by the real engine", () => {
  for (const example of ROW_EXAMPLES) assert.equal(rowOf(example.hole, boardFor(example.expected)), example.expected, example.hole);
  assert.equal(chartCategory(parseCards("Ks 8s"), parseCards("Kd 8c 2h")), "monster", "check question 1");
  assert.equal(chartCategory(parseCards("Ks Qh"), parseCards("Kd 8c 2h")), "strong", "the chart help example");
});

test("progress is per team and keeps every lesson (memory store)", async () => {
  await markDone("team-a", 3);
  await markDone("team-a", 1);
  await markDone("team-a", 3);
  assert.deepEqual(await getProgress("team-a"), [1, 3]);
  assert.deepEqual(await getProgress("team-b"), []);
  await assert.rejects(markDone("team-a", 99));
});

test("with v2 on, only lessons 1 to 6 exist (memory store)", async () => {
  process.env.V2_ENABLED = "true";
  try {
    await markDone("team-v2", 6);
    await assert.rejects(markDone("team-v2", 7));
    assert.deepEqual(await getProgress("team-v2"), [6]);
  } finally {
    delete process.env.V2_ENABLED;
  }
});
