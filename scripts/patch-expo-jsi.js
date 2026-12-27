// Xcode 26.0 (Swift 6.2) ne prevede ExpoModulesJSI 58.0.24: "sending 'slot' risks causing data races".
// Popravak koristi Expoov vlastiti UncheckedSendable omotač, isto kao ostatak tog modula.
// Pokreće se automatski nakon `npm install`.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'node_modules', 'expo-modules-jsi', 'apple', 'Sources',
  'ExpoModulesJSI', 'Runtime', 'Values', 'JavaScriptObject.swift');
if (!fs.existsSync(file)) process.exit(0);
let src = fs.readFileSync(file, 'utf8');
const before = `      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(slot), runtime)
      }`;
const after = `      let sendableSlot = UncheckedSendable(slot)
      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(sendableSlot.value), runtime)
      }`;
if (src.includes(after)) process.exit(0);
if (!src.includes(before)) {
  console.warn('patch-expo-jsi: kod se promijenio, popravak nije potreban ili ga treba osvježiti.');
  process.exit(0);
}
fs.writeFileSync(file, src.replace(before, after));
console.log('patch-expo-jsi: ExpoModulesJSI popravljen za Xcode 26.0');
