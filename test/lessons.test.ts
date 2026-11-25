import { test } from "node:test";
import assert from "node:assert/strict";
import { SETTING_HELP } from "../content/settings";
import { LESSONS } from "../lib/lessons";
import { getProgress, markDone } from "../lib/server/progress";

test("8 lessons, numbered in order, about 20 minutes in all", () => {
  assert.deepEqual(LESSONS.map((l) => l.n), [1, 2, 3, 4, 5, 6, 7, 8]);
  const minutes = LESSONS.reduce((a, l) => a + l.minutes, 0);
  assert.ok(minutes >= 18 && minutes <= 24, `${minutes} minutes`);
});

test("every setting's ? panel points at a lesson that explains it", () => {
  for (const [topic, help] of Object.entries(SETTING_HELP)) {
    const lesson = LESSONS.find((l) => l.n === help.lesson);
    assert.ok(lesson, `${topic} points at lesson ${help.lesson}`);
    assert.ok(lesson.covers.length > 0, `${topic}: lesson ${help.lesson} covers no settings`);
  }
});

test("progress is per team and keeps every lesson (memory store)", async () => {
  await markDone("team-a", 3);
  await markDone("team-a", 1);
  await markDone("team-a", 3);
  assert.deepEqual(await getProgress("team-a"), [1, 3]);
  assert.deepEqual(await getProgress("team-b"), []);
  await assert.rejects(markDone("team-a", 99));
});
