// Links the native addons loaded by the worklets into react-native-bare-kit's
// addon directories, which its native projects already pick up.
import link from 'bare-link'

const worklets = [
  'bare/beacon.js',
  'bare/bluetooth.js',
  'bare/checksum.js',
  'bare/hypercore/hypercore.mjs',
  'bare/hyperdb/hyperdb.mjs',
  'bare/ipc.js',
  'bare/lwp3.js',
  'bare/os.js',
  'bare/rocksdb/index.mjs',
  'bare/udx.js',
  'bare/videocapture.js',
  'bare/videoconverter.js'
]

const targets = {
  ios: {
    hosts: ['ios-arm64', 'ios-arm64-simulator', 'ios-x64-simulator'],
    out: 'node_modules/react-native-bare-kit/ios/addons'
  },
  android: {
    hosts: ['android-arm', 'android-arm64', 'android-ia32', 'android-x64'],
    out: 'node_modules/react-native-bare-kit/android/src/main/addons'
  }
}

const target = process.argv[2]

if (target in targets === false) {
  throw new Error(`Usage: node scripts/link.mjs <${Object.keys(targets).join('|')}>`)
}

const { hosts, out } = targets[target]

// The iOS device and simulators span more than one operating system, so they are linked into
// one XCFramework.
for await (const _ of link(worklets, { hosts, out, xcframework: target === 'ios' })) {
  // Nothing to do; the generator does the linking.
}
