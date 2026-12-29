import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
const source = readFileSync(join(process.cwd(), "app/dashboard/ai/GlobalAiAssistant.tsx"), "utf8");
test("voice transcription auto-sends after a two-second pause", () => {
  assert.match(source, /const VOICE_AUTO_SEND_DELAY_MS = 2000/);
  assert.match(source, /window\.setTimeout\([\s\S]*VOICE_AUTO_SEND_DELAY_MS\)/);
  assert.match(source, /void sendMessage\(undefined, voiceDraft\)/);
});
test("voice auto-send can be canceled or edited", () => {
  assert.match(source, /function cancelVoiceAutoSend\(\)/);
  assert.match(source, /onClick=\{cancelVoiceAutoSend\}/);
  assert.match(source, /cancelVoiceAutoSend\(\);\s*setInput\(event\.target\.value\)/);
});
test("voice recognition errors and manual stop do not send empty transcripts", () => {
  assert.match(source, /voiceRecognitionErrorRef\.current = true/);
  assert.match(source, /!suppressVoiceCommitRef\.current && !voiceRecognitionErrorRef\.current/);
  assert.match(source, /if \(voiceDraft\.trim\(\)\)/);
});
test("hidden global assistant cancels capture, pending sends and speech playback", () => {
  assert.match(source, /if \(isOpen\) return/);
  assert.match(source, /recognition\.abort\(\)/);
  assert.match(source, /window\.clearTimeout\(voiceSendTimeoutRef\.current\)/);
  assert.match(source, /window\.speechSynthesis\.cancel\(\)/);
});


test("voice auto-send behavior remains enabled without explanatory helper text", () => {
  assert.match(source, /const VOICE_AUTO_SEND_DELAY_MS = 2000/);
  assert.doesNotMatch(source, /Voice messages send automatically after a 2-second pause/);
  assert.doesNotMatch(source, /Enter to send/);
});
