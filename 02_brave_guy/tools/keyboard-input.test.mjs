import test from 'node:test';
import assert from 'node:assert/strict';
import {Input} from '../js/input.js';

test('keyboard controls run in combat and leave menu keys to the browser', t => {
  const win = new EventTarget(), doc = new EventTarget();
  doc.getElementById = () => new EventTarget();
  doc.querySelectorAll = () => [];
  Object.assign(globalThis, {window: win, document: doc, addEventListener: win.addEventListener.bind(win)});
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.addEventListener;
  });
  let playing = false;
  const input = new Input(() => playing);
  const send = (type, code, repeat = false) => {
    const event = Object.assign(new Event(type, {cancelable:true}), {code, repeat});
    win.dispatchEvent(event);
    return event.defaultPrevented;
  };

  for (const key of ['Space', 'ArrowDown', 'KeyJ']) assert.equal(send('keydown', key), false);
  assert.deepEqual(input.takeActions(), []);
  assert.equal(input.move().len, 0);
  assert.equal(input.held.size, 0);

  playing = true;
  assert.equal(send('keydown', 'ArrowDown'), true);
  assert.equal(input.move().y, 1);
  assert.equal(send('keydown', 'KeyJ'), true);
  send('keydown', 'KeyJ', true);
  assert.deepEqual(input.takeActions(), ['attack']);
  assert(input.held.has('attack'));

  playing = false;
  send('keyup', 'ArrowDown');
  send('keyup', 'KeyJ');
  assert.equal(input.move().len, 0);
  assert.equal(input.held.size, 0);
});
