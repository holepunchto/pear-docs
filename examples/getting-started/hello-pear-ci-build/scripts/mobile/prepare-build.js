const fs = require('node:fs')
const path = require('node:path')

const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const config = JSON.parse(fs.readFileSync('app.json', 'utf8'))
const platform = process.env.BUILD_PLATFORM
const run = process.env.GITHUB_RUN_NUMBER
const attempt = process.env.GITHUB_RUN_ATTEMPT

if (!['ios', 'android'].includes(platform)) throw new Error('Select ios or android')
if (
  typeof version !== 'string' ||
  !/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){2}$/.test(version)
) {
  throw new Error(
    'package.json version must be major.minor.patch with components from 0 to 999'
  )
}
if (!/^[1-9]\d*$/.test(run) || !/^[1-9]\d?$/.test(attempt)) {
  throw new Error(
    'GITHUB_RUN_NUMBER must be positive and GITHUB_RUN_ATTEMPT must be from 1 to 99'
  )
}
const buildNumber = Number(run) * 100 + Number(attempt)
if (!Number.isSafeInteger(buildNumber) || buildNumber > 2100000000) {
  throw new Error('Build number exceeds the Android version code limit')
}

const target = config.expo?.[platform]
const ios = platform === 'ios'
const applicationId = ios ? target?.bundleIdentifier : target?.package
const idPattern = ios
  ? /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
  : /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/
if (
  typeof applicationId !== 'string' ||
  !idPattern.test(applicationId) ||
  /^com\.anonymous(?:\.|$)/i.test(applicationId)
) {
  throw new Error(`Set a registered ${platform} application ID in app.json`)
}

const metadata = {
  platform,
  applicationId,
  version,
  buildNumber: String(buildNumber),
  ...(!ios && { versionCode: buildNumber }),
  repository: process.env.SOURCE_REPOSITORY,
  ref: process.env.SOURCE_REF,
  commit: process.env.SOURCE_COMMIT,
  buildRepository: process.env.GITHUB_REPOSITORY,
  runId: process.env.GITHUB_RUN_ID
}

if (ios) target.buildNumber = metadata.buildNumber
else target.versionCode = buildNumber

const packages = path.join(process.env.RUNNER_TEMP, 'packages')
fs.mkdirSync(packages, { recursive: true })
fs.writeFileSync('app.json', JSON.stringify(config, null, 2) + '\n')
fs.writeFileSync(
  path.join(packages, 'build-metadata.json'),
  JSON.stringify(metadata, null, 2) + '\n'
)
